package com.josh.syncday.core.timeline

import com.josh.syncday.core.domain.TimeSpan
import com.josh.syncday.core.time.MINUTES_PER_DAY
import com.josh.syncday.core.time.Minutes

data class Gap(override val startMinute: Minutes, override val endMinute: Minutes) : TimeSpan {
    val minutes: Int get() = endMinute - startMinute
}

fun mergeCoverage(spans: List<TimeSpan>): List<Gap> {
    val merged = mutableListOf<Gap>()
    for (span in spans) {
        val last = merged.lastOrNull()
        if (last != null && span.startMinute <= last.endMinute) {
            merged[merged.lastIndex] = last.copy(endMinute = maxOf(last.endMinute, span.endMinute))
        } else {
            merged += Gap(span.startMinute, span.endMinute)
        }
    }
    return merged
}

data class GapOptions(val minMinutes: Int = 10, val includeEdges: Boolean = false)

fun findGaps(spans: List<TimeSpan>, options: GapOptions = GapOptions()): List<Gap> {
    val covered = mergeCoverage(spans)
    val gaps = mutableListOf<Gap>()
    val first = covered.firstOrNull()
    if (options.includeEdges && first != null && first.startMinute > 0) gaps += Gap(0, first.startMinute)
    covered.zipWithNext { current, next -> gaps += Gap(current.endMinute, next.startMinute) }
    val last = covered.lastOrNull()
    if (options.includeEdges && last != null && last.endMinute < MINUTES_PER_DAY) gaps += Gap(last.endMinute, MINUTES_PER_DAY)
    return gaps.filter { it.endMinute - it.startMinute >= options.minMinutes }
}

/** The stretch two blocks share, or null when they only touch or miss. */
fun overlapWindow(a: TimeSpan, b: TimeSpan): Gap? {
    val start = maxOf(a.startMinute, b.startMinute)
    val end = minOf(a.endMinute, b.endMinute)
    return if (end <= start) null else Gap(start, end)
}

/** Overlapping or touching stretches folded into one, in time order. */
fun mergeSpans(spans: List<TimeSpan>): List<Gap> = mergeCoverage(spans.sortedBy { it.startMinute })
