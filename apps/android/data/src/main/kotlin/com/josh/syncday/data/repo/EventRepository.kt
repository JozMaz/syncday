package com.josh.syncday.data.repo

import com.josh.syncday.core.domain.ChecklistDraft
import com.josh.syncday.core.domain.ChecklistItem
import com.josh.syncday.core.domain.DefaultReminder
import com.josh.syncday.core.domain.DetailScope
import com.josh.syncday.core.domain.Frequency
import com.josh.syncday.core.domain.OccurrenceOverride
import com.josh.syncday.core.domain.OverrideStatus
import com.josh.syncday.core.domain.Priority
import com.josh.syncday.core.domain.Reminder
import com.josh.syncday.core.domain.ScheduleRule
import com.josh.syncday.core.domain.diffChecklist
import com.josh.syncday.core.domain.itemsForScope
import com.josh.syncday.core.events.RepeatChoice
import com.josh.syncday.core.newId
import com.josh.syncday.core.recurrence.expandDay
import com.josh.syncday.core.time.MINUTES_PER_DAY
import com.josh.syncday.core.time.Minutes
import com.josh.syncday.core.time.WeekdayMask
import com.josh.syncday.data.db.Store
import com.josh.syncday.data.db.Tables
import com.josh.syncday.data.db.edit
import com.josh.syncday.data.db.stamp
import com.josh.syncday.data.db.tombstone
import java.time.LocalDate

/** An event while it is being made or edited. */
data class EventDraft(
    val activityId: String,
    val title: String = "",
    val startMinute: Minutes = 540,
    val durationMin: Minutes = 60,
    val freq: Frequency = Frequency.none,
    val interval: Int = 1,
    val byWeekday: WeekdayMask? = null,
    val startDate: LocalDate,
    val untilDate: LocalDate? = null,
    val priority: Priority = Priority.none,
    val groupId: String? = null,
    val assigneeId: String? = null,
    val reminders: List<DefaultReminder> = emptyList(),
) {
    val repeats: Boolean get() = freq != Frequency.none
    val canSave: Boolean get() = activityId.isNotEmpty() && durationMin > 0
    val endMinute: Minutes get() = (startMinute + durationMin) % MINUTES_PER_DAY
    val trimmedTitle: String? get() = title.trim().ifEmpty { null }
    val repeatChoice: RepeatChoice get() = RepeatChoice(freq, byWeekday)

    /** An end before the start means the event runs past midnight. */
    fun withEnd(endMinute: Minutes): EventDraft {
        val span = endMinute - startMinute
        return copy(durationMin = if (span > 0) span else span + MINUTES_PER_DAY)
    }

    fun withRepeat(choice: RepeatChoice): EventDraft = copy(freq = choice.freq, byWeekday = choice.byWeekday)
}

/** An event's note and checklist, for the whole series or for one day. */
data class DetailsLayer(val notes: String = "", val checklist: List<ChecklistDraft> = emptyList())

data class EventDetailsDraft(
    val scope: DetailScope = DetailScope.series,
    val series: DetailsLayer = DetailsLayer(),
    val day: DetailsLayer = DetailsLayer(),
) {
    fun editedScope(freq: Frequency): DetailScope = if (freq == Frequency.none) DetailScope.series else scope
    operator fun get(scope: DetailScope): DetailsLayer = if (scope == DetailScope.series) series else day
    fun with(scope: DetailScope, layer: DetailsLayer) = if (scope == DetailScope.series) copy(series = layer) else copy(day = layer)
}

/** Whether a change is for one day of a repeating event or for all of it. */
enum class EditScope { Occurrence, Series }

data class EventEdit(val rule: ScheduleRule, val draft: EventDraft, val details: EventDetailsDraft)

/** Events: the rule, its one-day changes, reminders and details, written together. */
class EventRepository(private val store: Store, private val activities: ActivityRepository) {
    suspend fun load(ruleId: String, on: LocalDate): EventEdit? {
        val rule = store.get(Tables.rules, ruleId)?.takeIf { !it.isDeleted } ?: return null
        val overrides = store.byRef(Tables.overrides, ruleId).filter { !it.isDeleted }
        val occurrence = expandDay(listOf(rule), overrides, on).firstOrNull { it.ruleId == ruleId && it.date == on }
        val reminders = store.byRef(Tables.reminders, ruleId).filter { !it.isDeleted && it.enabled }.map { DefaultReminder(it.anchor, it.offsetMin) }
        val items = store.byRef(Tables.checklist, ruleId)
        val dayNotes = overrides.firstOrNull { it.occurrenceDate == on }?.notes
        val draft = EventDraft(
            activityId = occurrence?.activityId ?: rule.activityId,
            title = occurrence?.title ?: rule.title ?: "",
            startMinute = occurrence?.startMinute ?: rule.startMinute,
            durationMin = occurrence?.durationMin ?: rule.durationMin,
            freq = rule.freq, interval = rule.interval, byWeekday = rule.byWeekday, startDate = rule.startDate,
            untilDate = rule.untilDate, priority = occurrence?.priority ?: rule.priority, groupId = rule.groupId,
            assigneeId = rule.assigneeId, reminders = reminders,
        )
        val details = EventDetailsDraft(
            scope = rule.detailScope,
            series = DetailsLayer(rule.notes ?: "", itemsForScope(items, ruleId, null).map(::ChecklistDraft)),
            day = DetailsLayer(dayNotes ?: "", itemsForScope(items, ruleId, on).map(::ChecklistDraft)),
        )
        return EventEdit(rule, draft, details)
    }

    suspend fun create(draft: EventDraft, details: EventDetailsDraft = EventDetailsDraft()): String {
        val activityId = activities.ensureInGroup(draft.activityId, draft.groupId)
        val now = stamp()
        val rule = ScheduleRule(
            id = newId(), activityId = activityId, title = draft.trimmedTitle, startMinute = draft.startMinute,
            durationMin = draft.durationMin, freq = draft.freq, interval = draft.interval,
            byWeekday = if (draft.freq == Frequency.weekly) draft.byWeekday else null, startDate = draft.startDate,
            untilDate = draft.untilDate, priority = draft.priority, groupId = draft.groupId,
            assigneeId = if (draft.groupId == null) null else draft.assigneeId, createdAt = now, updatedAt = now,
        )
        store.save(Tables.rules, rule)
        replaceReminders(rule.id, draft.reminders)
        saveDetails(rule.id, draft.freq, draft.startDate, details, EventDetailsDraft())
        return rule.id
    }

    suspend fun save(ruleId: String, on: LocalDate, draft: EventDraft, details: EventDetailsDraft, loaded: EventDetailsDraft, scope: EditScope) {
        val activityId = activities.ensureInGroup(draft.activityId, draft.groupId)
        when (scope) {
            EditScope.Occurrence -> modifyOccurrence(ruleId, on) {
                it.copy(startMinute = draft.startMinute, durationMin = draft.durationMin, activityId = activityId, title = draft.trimmedTitle, priority = draft.priority)
            }
            EditScope.Series -> {
                store.edit(Tables.rules, ruleId) {
                    it.copy(
                        activityId = activityId, title = draft.trimmedTitle, startMinute = draft.startMinute,
                        durationMin = draft.durationMin, freq = draft.freq, interval = draft.interval,
                        byWeekday = if (draft.freq == Frequency.weekly) draft.byWeekday else null, byMonthDay = null,
                        startDate = draft.startDate, untilDate = draft.untilDate, priority = draft.priority,
                        groupId = draft.groupId, assigneeId = if (draft.groupId == null) null else draft.assigneeId,
                    )
                }
                replaceReminders(ruleId, draft.reminders)
            }
        }
        saveDetails(ruleId, draft.freq, on, details, loaded)
    }

    suspend fun remove(ruleId: String, on: LocalDate, scope: EditScope) = when (scope) {
        EditScope.Occurrence -> cancelOccurrence(ruleId, on)
        EditScope.Series -> deleteRule(ruleId)
    }

    suspend fun deleteRule(ruleId: String) {
        val now = stamp()
        store.tombstone(Tables.rules, listOf(ruleId), now)
        store.tombstone(Tables.overrides, store.byRef(Tables.overrides, ruleId).filter { !it.isDeleted }.map { it.id }, now)
    }

    /** A one-off copy of an occurrence on the same day: always the person's own. */
    suspend fun duplicate(ruleId: String, on: LocalDate, startMinute: Minutes, durationMin: Minutes, activityId: String, title: String?, priority: Priority): String? {
        store.get(Tables.rules, ruleId) ?: return null
        val now = stamp()
        val personal = activities.ensurePersonal(activityId)
        val rule = ScheduleRule(newId(), personal, title, null, startMinute, durationMin, startDate = on, priority = priority, createdAt = now, updatedAt = now)
        store.save(Tables.rules, rule)
        return rule.id
    }

    /** One day of a repeating event changed; the day's existing override is reused even when deleted. */
    suspend fun modifyOccurrence(ruleId: String, on: LocalDate, change: (OccurrenceOverride) -> OccurrenceOverride): String =
        upsertOverride(ruleId, on, OverrideStatus.modified, change)

    suspend fun cancelOccurrence(ruleId: String, on: LocalDate): String = upsertOverride(ruleId, on, OverrideStatus.cancelled) { it }

    suspend fun restoreOccurrence(ruleId: String, on: LocalDate) =
        store.tombstone(Tables.overrides, store.byRef(Tables.overrides, ruleId).filter { it.occurrenceDate == on && !it.isDeleted }.map { it.id })

    private suspend fun upsertOverride(ruleId: String, on: LocalDate, status: OverrideStatus, change: (OccurrenceOverride) -> OccurrenceOverride): String {
        val now = stamp()
        val existing = store.byRef(Tables.overrides, ruleId).filter { it.occurrenceDate == on }.sortedBy { it.isDeleted }.firstOrNull()
        if (existing != null) {
            store.save(Tables.overrides, change(existing).copy(status = status, deletedAt = null, updatedAt = now))
            return existing.id
        }
        val groupId = store.get(Tables.rules, ruleId)?.groupId
        val row = change(OccurrenceOverride(newId(), ruleId, on, status, groupId = groupId, createdAt = now, updatedAt = now)).copy(status = status)
        store.save(Tables.overrides, row)
        return row.id
    }

    suspend fun replaceReminders(ruleId: String, specs: List<DefaultReminder>) {
        val now = stamp()
        store.tombstone(Tables.reminders, store.byRef(Tables.reminders, ruleId).filter { !it.isDeleted }.map { it.id }, now)
        store.save(Tables.reminders, specs.map { Reminder(newId(), ruleId, it.anchor, it.offsetMin, true, now, now) })
    }

    private suspend fun saveDetails(ruleId: String, freq: Frequency, on: LocalDate, details: EventDetailsDraft, loaded: EventDetailsDraft) {
        val notes = details.series.notes.trim().ifEmpty { null }
        val scope = details.editedScope(freq)
        store.edit(Tables.rules, ruleId) { it.copy(detailScope = scope, notes = notes) }
        saveChecklist(ruleId, null, details.series.checklist)
        if (freq == Frequency.none) return
        val dayNotes = details.day.notes.trim().ifEmpty { null }
        if (dayNotes != loaded.day.notes.trim().ifEmpty { null }) modifyOccurrence(ruleId, on) { it.copy(notes = dayNotes) }
        saveChecklist(ruleId, on, details.day.checklist)
    }

    suspend fun saveChecklist(ruleId: String, scope: LocalDate?, drafts: List<ChecklistDraft>) {
        val existing = itemsForScope(store.byRef(Tables.checklist, ruleId), ruleId, scope)
        val diff = diffChecklist(existing, drafts)
        if (diff.isEmpty) return
        val now = stamp()
        val groupId = store.get(Tables.rules, ruleId)?.groupId
        store.save(Tables.checklist, diff.inserts.map {
            ChecklistItem(newId(), ruleId, scope, it.text, null, it.sortOrder, it.indent.takeIf { level -> level > 0 }, groupId, createdAt = now, updatedAt = now)
        })
        for (line in diff.updates) {
            store.edit(Tables.checklist, line.id, now) { it.copy(text = line.text, sortOrder = line.sortOrder, indent = line.indent.takeIf { level -> level > 0 }) }
        }
        store.tombstone(Tables.checklist, diff.removals, now)
    }
}
