package com.josh.syncday.core.templates

import com.josh.syncday.core.domain.Occurrence
import com.josh.syncday.core.domain.Priority
import com.josh.syncday.core.domain.SyncRow
import com.josh.syncday.core.domain.Timestamp
import com.josh.syncday.core.time.Minutes
import kotlinx.serialization.Serializable
import java.time.LocalDate

@Serializable
data class DayTemplateItem(
    val activityId: String,
    val title: String? = null,
    val startMinute: Minutes,
    val durationMin: Minutes,
    val priority: Priority = Priority.none,
    val groupId: String? = null,
)

/** A saved day: the plans of one day, to lay onto another in one go. */
@Serializable
data class DayTemplate(
    override val id: String,
    val name: String,
    val items: List<DayTemplateItem>,
    override val createdAt: Timestamp,
    override val updatedAt: Timestamp,
    override val deletedAt: Timestamp? = null,
) : SyncRow {
    val span: Pair<Minutes, Minutes>?
        get() {
            val start = items.minOfOrNull { it.startMinute } ?: return null
            return start to items.maxOf { it.startMinute + it.durationMin }
        }
}

const val DAY_TEMPLATE_ITEM_LIMIT = 60

fun dayTemplateItems(occurrences: List<Occurrence>, on: LocalDate, including: Set<String>): List<DayTemplateItem> =
    occurrences.filter { it.date == on && it.ruleId in including }
        .sortedWith(compareBy({ it.startMinute }, { it.durationMin }, { it.key }))
        .take(DAY_TEMPLATE_ITEM_LIMIT)
        .map { DayTemplateItem(it.activityId, it.title, it.startMinute, it.durationMin, it.priority, it.groupId) }
