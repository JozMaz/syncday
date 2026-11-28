package com.josh.syncday.data.repo

import com.josh.syncday.core.domain.UserSettings
import com.josh.syncday.core.focus.FocusSession
import com.josh.syncday.core.groups.EventResponse
import com.josh.syncday.core.groups.GroupNote
import com.josh.syncday.core.groups.RsvpAnswer
import com.josh.syncday.core.habits.Habit
import com.josh.syncday.core.habits.HabitAudience
import com.josh.syncday.core.habits.HabitDraft
import com.josh.syncday.core.habits.HabitLog
import com.josh.syncday.core.habits.applying
import com.josh.syncday.core.newId
import com.josh.syncday.core.time.Minutes
import com.josh.syncday.data.db.Store
import com.josh.syncday.data.db.Tables
import com.josh.syncday.data.db.edit
import com.josh.syncday.data.db.stamp
import com.josh.syncday.data.db.tombstone
import java.time.LocalDate

/** Who is coming, and announcements: one answer per person per occurrence. */
class ClubRepository(private val store: Store) {
    suspend fun answer(ruleId: String, on: LocalDate, groupId: String, answer: RsvpAnswer, viewerId: String?) {
        val now = stamp()
        val mine = store.byRef(Tables.responses, ruleId)
            .firstOrNull { it.occurrenceDate == on && (it.authorId == null || it.authorId == viewerId) }
        if (mine != null) {
            store.save(Tables.responses, mine.copy(answer = answer, deletedAt = null, updatedAt = now))
            return
        }
        store.save(Tables.responses, EventResponse(newId(), ruleId, on, answer, groupId, createdAt = now, updatedAt = now))
    }

    suspend fun post(groupId: String, text: String) {
        val now = stamp()
        store.save(Tables.notes, GroupNote(newId(), text.trim(), groupId, createdAt = now, updatedAt = now))
    }

    suspend fun deleteNote(id: String) = store.tombstone(Tables.notes, listOf(id))
}

class HabitRepository(private val store: Store) {
    suspend fun create(draft: HabitDraft, audience: HabitAudience): Habit {
        val now = stamp()
        val sortOrder = (store.live(Tables.habits).maxOfOrNull { it.sortOrder } ?: -1) + 1
        val habit = Habit(newId(), draft.name.trim(), draft.symbol, draft.color, draft.kind, draft.unit, draft.target, draft.step, draft.byWeekday, draft.remindEveryMin, draft.windowFrom, draft.windowTo, sortOrder, false, audience.groupId, null, audience.assigneeId, now, now)
        store.save(Tables.habits, habit)
        return habit
    }

    suspend fun update(id: String, draft: HabitDraft, audience: HabitAudience) = store.edit(Tables.habits, id) { it.applying(draft, audience) }

    suspend fun delete(id: String) = store.tombstone(Tables.habits, listOf(id))

    suspend fun log(habit: Habit, on: LocalDate, minute: Minutes, amount: Int) {
        val now = stamp()
        store.save(Tables.habitLogs, HabitLog(newId(), habit.id, on, amount, minute, habit.groupId, createdAt = now, updatedAt = now))
    }

    /** Takes back the viewer's latest tap of the day. */
    suspend fun undoLast(habitId: String, on: LocalDate, viewerId: String?) {
        val last = store.byRef(Tables.habitLogs, habitId)
            .filter { !it.isDeleted && it.date == on && (it.authorId == null || it.authorId == viewerId) }
            .maxByOrNull { it.createdAt } ?: return
        store.tombstone(Tables.habitLogs, listOf(last.id))
    }
}

class SettingsRepository(private val store: Store) {
    suspend fun update(ownerId: String, change: (UserSettings) -> UserSettings) {
        val now = stamp()
        val current = store.get(Tables.settings, ownerId) ?: UserSettings(id = ownerId, createdAt = now, updatedAt = now)
        store.save(Tables.settings, change(current).copy(updatedAt = now))
    }
}

class FocusRepository(private val store: Store) {
    suspend fun record(activityId: String?, ruleId: String?, date: LocalDate, startedAt: String, minutes: Int) {
        if (minutes <= 0) return
        val now = stamp()
        store.save(Tables.focusSessions, FocusSession(newId(), activityId, ruleId, date, startedAt, minutes, now, now))
    }
}
