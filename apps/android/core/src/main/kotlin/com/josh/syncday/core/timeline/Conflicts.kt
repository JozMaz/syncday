package com.josh.syncday.core.timeline

import com.josh.syncday.core.domain.DaySegment
import com.josh.syncday.core.domain.TimeSpan
import com.josh.syncday.core.time.Minutes

fun segmentsOverlap(a: TimeSpan, b: TimeSpan): Boolean = a.startMinute < b.endMinute && b.startMinute < a.endMinute

/**
 * Which events each one actually collides with. Only direct overlaps count, and
 * only segments with at least one conflict appear in the map.
 */
fun conflictsFor(segments: List<DaySegment>): Map<String, List<DaySegment>> {
    val out = HashMap<String, MutableList<DaySegment>>()
    val active = mutableListOf<DaySegment>()
    for (segment in segments.sortedBy { it.startMinute }) {
        active.removeAll { it.endMinute <= segment.startMinute }
        for (open in active) {
            if (!segmentsOverlap(open, segment)) continue
            out.getOrPut(open.key) { mutableListOf() } += segment
            out.getOrPut(segment.key) { mutableListOf() } += open
        }
        active += segment
    }
    return out.mapValues { (_, list) -> list.sortedBy { it.startMinute } }
}

/** A stretch being edited; `ruleId` is the event itself, which must not clash with itself. */
data class Slot(override val startMinute: Minutes, override val endMinute: Minutes, val ruleId: String? = null) : TimeSpan

fun conflictsWithSlot(slot: Slot, segments: List<DaySegment>): List<DaySegment> =
    segments.filter { it.ruleId != slot.ruleId && segmentsOverlap(slot, it) }.sortedBy { it.startMinute }
