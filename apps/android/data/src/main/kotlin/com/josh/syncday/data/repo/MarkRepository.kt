package com.josh.syncday.data.repo

import com.josh.syncday.core.domain.ChecklistItem
import com.josh.syncday.core.domain.MarkOutcome
import com.josh.syncday.core.domain.OccurrenceMark
import com.josh.syncday.core.domain.itemsForScope
import com.josh.syncday.core.domain.nextSortOrder
import com.josh.syncday.core.newId
import com.josh.syncday.data.db.Store
import com.josh.syncday.data.db.Tables
import com.josh.syncday.data.db.edit
import com.josh.syncday.data.db.stamp
import com.josh.syncday.data.db.tombstone
import java.time.LocalDate

/** Done and skipped, private to the account: ticking a shared event never ticks it for the group. */
class MarkRepository(private val store: Store) {
    suspend fun mark(ruleId: String, on: LocalDate, outcome: MarkOutcome) {
        val now = stamp()
        val existing = store.byRef(Tables.marks, ruleId).filter { it.occurrenceDate == on }
        if (existing.isNotEmpty()) {
            store.save(Tables.marks, existing.map { it.copy(outcome = outcome, deletedAt = null, updatedAt = now) })
            return
        }
        store.save(Tables.marks, OccurrenceMark(newId(), ruleId, on, outcome, now, now))
    }

    suspend fun clear(ruleId: String, on: LocalDate) =
        store.tombstone(Tables.marks, store.byRef(Tables.marks, ruleId).filter { it.occurrenceDate == on && !it.isDeleted }.map { it.id })
}

/** An event's checklist as the detail screen changes it, line by line. */
class ChecklistRepository(private val store: Store) {
    suspend fun add(ruleId: String, scope: LocalDate?, text: String) {
        val existing = itemsForScope(store.byRef(Tables.checklist, ruleId), ruleId, scope)
        val now = stamp()
        val groupId = store.get(Tables.rules, ruleId)?.groupId
        store.save(Tables.checklist, ChecklistItem(newId(), ruleId, scope, text.trim(), null, nextSortOrder(existing), null, groupId, createdAt = now, updatedAt = now))
    }

    suspend fun setDone(ids: List<String>, on: LocalDate?) {
        val now = stamp()
        ids.forEach { id -> store.edit(Tables.checklist, id, now) { it.copy(doneOn = on) } }
    }

    suspend fun setIndent(id: String, indent: Int) {
        val level = indent.coerceIn(0, ChecklistItem.MAX_INDENT)
        store.edit(Tables.checklist, id) { it.copy(indent = level.takeIf { it > 0 }) }
    }

    suspend fun rename(id: String, text: String) = store.edit(Tables.checklist, id) { it.copy(text = text.trim()) }

    suspend fun remove(id: String) = store.tombstone(Tables.checklist, listOf(id))
}
