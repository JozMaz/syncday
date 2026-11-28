package com.josh.syncday.data.repo

import com.josh.syncday.core.domain.ScheduleRule
import com.josh.syncday.core.newId
import com.josh.syncday.core.recurrence.expandDay
import com.josh.syncday.core.templates.DayTemplate
import com.josh.syncday.core.templates.dayTemplateItems
import com.josh.syncday.data.db.Store
import com.josh.syncday.data.db.Tables
import com.josh.syncday.data.db.edit
import com.josh.syncday.data.db.stamp
import com.josh.syncday.data.db.tombstone
import java.time.LocalDate

data class TemplateApplied(val added: Int, val skipped: Int)

/** Saved days: made from a day's plans, laid onto another day as one-off events. */
class TemplateRepository(private val store: Store) {
    suspend fun save(name: String, from: LocalDate, including: Set<String>): DayTemplate? {
        val items = dayTemplateItems(expandDay(store.live(Tables.rules), store.live(Tables.overrides), from), from, including)
        if (items.isEmpty()) return null
        val now = stamp()
        return DayTemplate(newId(), name, items, now, now).also { store.save(Tables.templates, it) }
    }

    suspend fun rename(id: String, name: String) = store.edit(Tables.templates, id) { it.copy(name = name) }

    suspend fun delete(id: String) = store.tombstone(Tables.templates, listOf(id))

    /**
     * Adds the template's plans to `date` as one-off events. A plan shared with
     * a group the viewer can no longer add to becomes their own, unless its
     * activity belongs to that group, in which case it is left out.
     */
    suspend fun apply(template: DayTemplate, date: LocalDate, writableGroups: Set<String>): TemplateApplied {
        val activities = store.live(Tables.activities).associateBy { it.id }
        var added = 0
        var skipped = 0
        val rules = mutableListOf<ScheduleRule>()
        for (item in template.items) {
            val activity = activities[item.activityId]
            if (activity == null) {
                skipped++
                continue
            }
            val groupId = item.groupId?.takeIf { it in writableGroups }
            if (activity.groupId != null && activity.groupId != groupId) {
                skipped++
                continue
            }
            val now = stamp()
            rules += ScheduleRule(
                id = newId(), activityId = item.activityId, title = item.title, startMinute = item.startMinute,
                durationMin = item.durationMin, startDate = date, priority = item.priority, groupId = groupId,
                createdAt = now, updatedAt = now,
            )
            added++
        }
        if (rules.isNotEmpty()) store.save(Tables.rules, rules)
        return TemplateApplied(added, skipped)
    }
}
