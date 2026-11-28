package com.josh.syncday.core.planning

import com.josh.syncday.core.domain.Activity
import com.josh.syncday.core.domain.Occurrence
import com.josh.syncday.core.time.Minutes
import com.josh.syncday.core.timeline.Gap
import kotlin.math.abs

data class GapSuggestion(
    val activityId: String,
    val startMinute: Minutes,
    val durationMin: Int,
    /** How often this was done around this time of day in the history window. */
    val timesAround: Int,
)

/** Within this many minutes of the gap's start counts as "around this time". */
private const val NEAR_MIN = 90
private const val MIN_SLOT = 15

/**
 * What to do with a free stretch, from what the person usually does at this
 * time of day. A suggestion never runs past the gap; an activity longer than
 * the gap is offered at the gap's length.
 */
fun suggestForGap(gap: Gap, activities: List<Activity>, history: List<Occurrence>, limit: Int = 3): List<GapSuggestion> {
    val length = gap.endMinute - gap.startMinute
    if (length < MIN_SLOT) return emptyList()
    val near = HashMap<String, Int>()
    for (occurrence in history) if (abs(occurrence.startMinute - gap.startMinute) <= NEAR_MIN) near.merge(occurrence.activityId, 1, Int::plus)
    return activities.filter { !it.isArchived && it.deletedAt == null }
        .withIndex()
        .sortedWith(compareByDescending<IndexedValue<Activity>> { near[it.value.id] ?: 0 }.thenBy { it.value.sortOrder }.thenBy { it.index })
        .take(maxOf(0, limit))
        .map { GapSuggestion(it.value.id, gap.startMinute, minOf(it.value.defaultDurationMin, length), near[it.value.id] ?: 0) }
}
