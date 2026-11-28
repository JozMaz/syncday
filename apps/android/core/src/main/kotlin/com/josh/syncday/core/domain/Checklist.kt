package com.josh.syncday.core.domain

import com.josh.syncday.core.time.Minutes
import kotlinx.serialization.Serializable
import java.time.LocalDate

/**
 * A line under an event's note. `occurrenceDate` is the scope: null when the
 * line belongs to the event and every repeat shows it, a day when it belongs to
 * that one day.
 */
@Serializable
data class ChecklistItem(
    override val id: String,
    val ruleId: String,
    val occurrenceDate: Day? = null,
    val text: String,
    /** The day the line was ticked on, so a shared line shares its text but not its ticks. */
    val doneOn: Day? = null,
    val sortOrder: Int = 0,
    /** Levels in from the list's edge, making it a sub-task of the nearest line further out. */
    val indent: Int? = null,
    override val groupId: String? = null,
    override val authorId: String? = null,
    override val createdAt: Timestamp,
    override val updatedAt: Timestamp,
    override val deletedAt: Timestamp? = null,
) : SharedRow {
    val level: Int get() = (indent ?: 0).coerceIn(0, MAX_INDENT)

    fun isDone(on: LocalDate): Boolean = doneOn == on

    companion object {
        const val MAX_INDENT = 3
    }
}

fun itemsForScope(items: List<ChecklistItem>, ruleId: String, scope: LocalDate?): List<ChecklistItem> =
    items.filter { !it.isDeleted && it.ruleId == ruleId && it.occurrenceDate == scope }
        .sortedWith(compareBy({ it.sortOrder }, { it.createdAt }))

/** A line and its sub-tasks: ticking a line ticks its sub-tasks with it. */
fun checklistBranch(item: ChecklistItem, items: List<ChecklistItem>): List<ChecklistItem> {
    val start = items.indexOfFirst { it.id == item.id }
    if (start < 0) return listOf(item)
    return listOf(items[start]) + items.drop(start + 1).takeWhile { it.level > item.level }
}

data class ChecklistProgress(val done: Int, val total: Int)

fun checklistProgress(items: List<ChecklistItem>, on: LocalDate): ChecklistProgress =
    ChecklistProgress(items.count { it.isDone(on) }, items.size)

/** How many lines a block may preview on the day: tied to its length, so a list never crowds the day. */
fun checklistCapacity(durationMin: Minutes): Int = if (durationMin < 45) 0 else minOf(6, durationMin / 30)

data class ChecklistPreview(val shown: List<ChecklistItem>, val hidden: Int)

/** Keeps the written order: floating done lines to the end would move one out from under the finger. */
fun checklistPreview(items: List<ChecklistItem>, durationMin: Minutes): ChecklistPreview {
    val capacity = checklistCapacity(durationMin)
    return ChecklistPreview(items.take(capacity), maxOf(0, items.size - capacity))
}

fun nextSortOrder(items: List<ChecklistItem>): Int = (items.maxOfOrNull { it.sortOrder } ?: -1) + 1

/** A line while it is being edited; `id` is null until it is first saved. */
data class ChecklistDraft(val id: String? = null, val text: String, val indent: Int = 0) {
    constructor(item: ChecklistItem) : this(item.id, item.text, item.level)
}

data class ChecklistDiff(
    val inserts: List<Insert> = emptyList(),
    val updates: List<Update> = emptyList(),
    val removals: List<String> = emptyList(),
) {
    data class Insert(val text: String, val sortOrder: Int, val indent: Int = 0)
    data class Update(val id: String, val text: String, val sortOrder: Int, val indent: Int = 0)

    val isEmpty: Boolean get() = inserts.isEmpty() && updates.isEmpty() && removals.isEmpty()
}

/** What a form has to write to turn `existing` into `drafts`. Ticks are left alone. */
fun diffChecklist(existing: List<ChecklistItem>, drafts: List<ChecklistDraft>): ChecklistDiff {
    val kept = HashSet<String>()
    val inserts = mutableListOf<ChecklistDiff.Insert>()
    val updates = mutableListOf<ChecklistDiff.Update>()
    drafts.forEachIndexed { sortOrder, draft ->
        val text = draft.text.trim()
        if (text.isEmpty()) return@forEachIndexed
        val match = draft.id?.let { id -> existing.firstOrNull { it.id == id } }
        if (match == null) {
            inserts += ChecklistDiff.Insert(text, sortOrder, draft.indent)
            return@forEachIndexed
        }
        kept += match.id
        if (match.text != text || match.sortOrder != sortOrder || match.level != draft.indent) {
            updates += ChecklistDiff.Update(match.id, text, sortOrder, draft.indent)
        }
    }
    return ChecklistDiff(inserts, updates, existing.filter { it.id !in kept }.map { it.id })
}
