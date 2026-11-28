package com.josh.syncday.data.query

import com.josh.syncday.core.domain.Activity
import com.josh.syncday.core.domain.ChecklistItem
import com.josh.syncday.core.domain.DaySegment
import com.josh.syncday.core.domain.MarkIndex
import com.josh.syncday.core.domain.OccurrenceOverride
import com.josh.syncday.core.domain.Reminder
import com.josh.syncday.core.domain.ScheduleRule
import com.josh.syncday.core.domain.indexMarks
import com.josh.syncday.core.groups.EventResponse
import com.josh.syncday.core.recurrence.expandDay
import com.josh.syncday.core.timeline.conflictsFor
import com.josh.syncday.core.timeline.segmentsForDay
import com.josh.syncday.data.db.Store
import com.josh.syncday.data.db.Tables
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.flowOn
import java.time.LocalDate

/** Everything the plans need, read once and shared by Today, the detail sheet and the editor. */
data class Schedule(
    val rules: List<ScheduleRule>,
    val overrides: List<OccurrenceOverride>,
    /** Deleted ones included, so a card keeps its look after its activity goes. */
    val activities: Map<String, Activity>,
    val marks: MarkIndex,
    val checklist: List<ChecklistItem>,
    val responses: List<EventResponse>,
    val reminders: List<Reminder>,
) {
    val rulesById: Map<String, ScheduleRule> = rules.associateBy { it.id }

    fun day(date: LocalDate): DayView {
        val segments = segmentsForDay(expandDay(rules, overrides, date), date)
        return DayView(date, segments, conflictsFor(segments))
    }

    fun activity(id: String): Activity? = activities[id]
}

/** One day's plans, clipped to it, with what collides with what. */
data class DayView(val date: LocalDate, val segments: List<DaySegment>, val conflicts: Map<String, List<DaySegment>>)

/**
 * What the screens read, kept warm for the whole app so a screen opening on
 * top of another shows its data on the first frame instead of loading it again.
 */
class Queries(private val store: Store, private val scope: CoroutineScope) {
    val schedule: StateFlow<Schedule?> = combine(
        store.observeLive(Tables.rules),
        store.observeLive(Tables.overrides),
        store.observe(Tables.activities),
        store.observe(Tables.marks),
        store.observeLive(Tables.checklist),
        store.observeLive(Tables.responses),
        store.observeLive(Tables.reminders),
    ) { values ->
        @Suppress("UNCHECKED_CAST")
        Schedule(
            rules = values[0] as List<ScheduleRule>,
            overrides = values[1] as List<OccurrenceOverride>,
            activities = (values[2] as List<Activity>).associateBy { it.id },
            marks = indexMarks(values[3] as List<com.josh.syncday.core.domain.OccurrenceMark>),
            checklist = values[4] as List<ChecklistItem>,
            responses = values[5] as List<EventResponse>,
            reminders = values[6] as List<Reminder>,
        )
    }.flowOn(Dispatchers.Default).stateIn(scope, SharingStarted.Eagerly, null)

    private fun <T : Any> live(table: com.josh.syncday.data.db.Table<T>): StateFlow<List<T>> =
        store.observeLive(table).stateIn(scope, SharingStarted.Eagerly, emptyList())

    val activities: StateFlow<List<Activity>> = live(Tables.activities)
    val habits = live(Tables.habits)
    val habitLogs = live(Tables.habitLogs)
    val notes = live(Tables.notes)
    val templates = live(Tables.templates)
    val focusSessions = live(Tables.focusSessions)
    val settings = live(Tables.settings)
    val pendingCount: Flow<Int> = store.dao.observePendingCount()
}
