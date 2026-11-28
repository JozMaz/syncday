package com.josh.syncday.data.repo

import com.josh.syncday.core.domain.MarkOutcome
import com.josh.syncday.core.domain.ScheduleRule
import com.josh.syncday.core.domain.indexMarks
import com.josh.syncday.core.newId
import com.josh.syncday.core.planning.RolloverOptions
import com.josh.syncday.core.planning.planRollover
import com.josh.syncday.core.planning.unfinishedOn
import com.josh.syncday.core.recurrence.expandDay
import com.josh.syncday.core.timeline.Moment
import com.josh.syncday.core.timeline.segmentsForDay
import com.josh.syncday.data.db.Store
import com.josh.syncday.data.db.Tables
import com.josh.syncday.data.db.stamp
import java.time.LocalDate

/** Moves what was left undone: each leftover is skipped where it was and copied to the first free time on the new day. */
class PlanningRepository(private val store: Store, private val marks: MarkRepository, private val activities: ActivityRepository) {
    suspend fun carryOver(from: LocalDate, to: LocalDate, now: Moment): Int {
        val rules = store.live(Tables.rules)
        val overrides = store.live(Tables.overrides)
        val index = indexMarks(store.live(Tables.marks))
        val segments = { date: LocalDate -> segmentsForDay(expandDay(rules, overrides, date), date) }
        val items = unfinishedOn(segments(from), index).filter { from < now.date || it.endMinute <= now.minute }
        val slots = planRollover(items, segments(to), RolloverOptions(notBefore = if (to == now.date) now.minute else 0))
        val byId = rules.associateBy { it.id }
        var moved = 0
        for (slot in slots) {
            val rule = byId[slot.segment.ruleId] ?: continue
            marks.mark(rule.id, slot.segment.occurrenceDate, MarkOutcome.skipped)
            val stamp = stamp()
            store.save(
                Tables.rules,
                ScheduleRule(
                    id = newId(), activityId = activities.ensurePersonal(rule.activityId), title = rule.title, notes = rule.notes,
                    startMinute = slot.startMinute, durationMin = rule.durationMin, startDate = to, priority = rule.priority,
                    createdAt = stamp, updatedAt = stamp,
                ),
            )
            moved++
        }
        return moved
    }
}
