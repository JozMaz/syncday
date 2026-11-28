package com.josh.syncday.core.planning

import com.josh.syncday.core.domain.DaySegment
import com.josh.syncday.core.domain.MarkIndex
import com.josh.syncday.core.domain.markOf
import com.josh.syncday.core.time.Minutes
import com.josh.syncday.core.timeline.Gap
import com.josh.syncday.core.timeline.GapOptions
import com.josh.syncday.core.timeline.findGaps

/**
 * Occurrences from a day that nobody marked done or missed. Only whole events
 * that started on that day count; the tail of last night's block does not.
 */
fun unfinishedOn(segments: List<DaySegment>, marks: MarkIndex): List<DaySegment> =
    segments.filter { !it.continuesFromPrevDay && marks.markOf(it.ruleId, it.occurrenceDate) == null }

data class RolloverSlot(val segment: DaySegment, val startMinute: Minutes)

data class RolloverOptions(
    /** Nothing is placed before this, e.g. the current minute when moving to today. */
    val notBefore: Minutes = 0,
    val dayStart: Minutes = 480,
    val dayEnd: Minutes = 1320,
)

/**
 * Finds each carried-over event the first free stretch that fits on the target
 * day, packing them in order. One that fits nowhere keeps its original time.
 */
fun planRollover(items: List<DaySegment>, targetDay: List<DaySegment>, options: RolloverOptions = RolloverOptions()): List<RolloverSlot> {
    val from = maxOf(options.dayStart, options.notBefore)
    val dayEnd = options.dayEnd
    val taken = targetDay.map { Gap(it.startMinute, it.endMinute) }.toMutableList()
    val out = mutableListOf<RolloverSlot>()
    for (segment in items) {
        val duration = segment.endMinute - segment.startMinute
        val bounds = (listOf(Gap(0, from)) + taken + listOf(Gap(dayEnd, dayEnd))).sortedBy { it.startMinute }
        val gap = findGaps(bounds, GapOptions(minMinutes = duration)).firstOrNull { it.startMinute >= from && it.startMinute + duration <= dayEnd }
        val startMinute = gap?.startMinute ?: segment.startMinute
        out += RolloverSlot(segment, startMinute)
        taken += Gap(startMinute, startMinute + duration)
    }
    return out
}
