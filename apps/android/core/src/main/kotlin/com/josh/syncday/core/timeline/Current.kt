package com.josh.syncday.core.timeline

import com.josh.syncday.core.domain.DaySegment
import com.josh.syncday.core.domain.Occurrence
import com.josh.syncday.core.time.MINUTES_PER_DAY
import com.josh.syncday.core.time.Minutes
import com.josh.syncday.core.time.daysTo
import java.time.LocalDate

/** A day and a minute on it: "now" as the timeline sees it. */
data class Moment(val date: LocalDate, val minute: Minutes)

private fun startAbs(segment: DaySegment, reference: LocalDate) = reference.daysTo(segment.date) * MINUTES_PER_DAY + segment.startMinute
private fun endAbs(segment: DaySegment, reference: LocalDate) = reference.daysTo(segment.date) * MINUTES_PER_DAY + segment.endMinute

/**
 * Everything under way at `moment`. With nested blocks (a Meeting inside Work)
 * the innermost one is what the person is doing, so the latest started comes first.
 */
fun findRunningSegments(segments: List<DaySegment>, moment: Moment): List<DaySegment> =
    segments.withIndex()
        .filter { (_, s) -> startAbs(s, moment.date) <= moment.minute && endAbs(s, moment.date) > moment.minute }
        .sortedWith(compareByDescending<IndexedValue<DaySegment>> { startAbs(it.value, moment.date) }.thenBy { it.index })
        .map { it.value }

fun findCurrentSegment(segments: List<DaySegment>, moment: Moment): DaySegment? = findRunningSegments(segments, moment).firstOrNull()

fun findNextSegment(segments: List<DaySegment>, moment: Moment): DaySegment? {
    var best: DaySegment? = null
    var bestStart = Int.MAX_VALUE
    for (segment in segments) {
        val start = startAbs(segment, moment.date)
        if (start <= moment.minute || (best != null && start >= bestStart)) continue
        best = segment
        bestStart = start
    }
    return best
}

fun segmentProgress(segment: DaySegment, moment: Moment): Double {
    val start = startAbs(segment, moment.date)
    val end = endAbs(segment, moment.date)
    if (end <= start) return 0.0
    return ((moment.minute - start).toDouble() / (end - start)).coerceIn(0.0, 1.0)
}

fun minutesRemaining(segment: DaySegment, moment: Moment): Int = maxOf(0, endAbs(segment, moment.date) - moment.minute)

fun minutesUntil(segment: DaySegment, moment: Moment): Int = maxOf(0, startAbs(segment, moment.date) - moment.minute)

data class NowSnapshot(
    val current: DaySegment? = null,
    /** Everything under way, `current` first. */
    val running: List<DaySegment> = listOfNotNull(current),
    val next: DaySegment? = null,
    val progress: Double = 0.0,
    val remainingMin: Int = 0,
    val untilNextMin: Int? = null,
) {
    /** The same moment with another block under way in front, for when the person picks it. */
    fun focused(on: DaySegment, moment: Moment): NowSnapshot = copy(
        current = on,
        running = listOf(on) + running.filter { it.key != on.key },
        progress = segmentProgress(on, moment),
        remainingMin = minutesRemaining(on, moment),
    )
}

/** Shared by the Today card and every widget. */
fun buildNowSnapshot(segments: List<DaySegment>, moment: Moment): NowSnapshot {
    val running = findRunningSegments(segments, moment)
    val current = running.firstOrNull()
    val next = findNextSegment(segments, moment)
    return NowSnapshot(
        current = current,
        running = running,
        next = next,
        progress = current?.let { segmentProgress(it, moment) } ?: 0.0,
        remainingMin = current?.let { minutesRemaining(it, moment) } ?: 0,
        untilNextMin = next?.let { minutesUntil(it, moment) },
    )
}

sealed interface OccurrencePhase {
    data class Upcoming(val minutesUntil: Int) : OccurrencePhase
    data class Running(val minutesLeft: Int, val progress: Double) : OccurrencePhase
    data class Ended(val minutesAgo: Int) : OccurrencePhase
}

fun phaseOf(occurrence: Occurrence, now: Moment): OccurrencePhase {
    val untilStart = now.date.daysTo(occurrence.date) * MINUTES_PER_DAY + occurrence.startMinute - now.minute
    if (untilStart > 0) return OccurrencePhase.Upcoming(untilStart)
    val elapsed = -untilStart
    if (elapsed < occurrence.durationMin) {
        return OccurrencePhase.Running(occurrence.durationMin - elapsed, elapsed.toDouble() / occurrence.durationMin)
    }
    return OccurrencePhase.Ended(elapsed - occurrence.durationMin)
}

/** The moments in the next day when what is on now or next changes, for widget updates. */
fun timelineTransitions(segments: List<DaySegment>, moment: Moment, limit: Int = 40): List<Minutes> {
    val horizon = moment.minute + MINUTES_PER_DAY
    val points = sortedSetOf(moment.minute)
    for (segment in segments) {
        val offset = moment.date.daysTo(segment.date) * MINUTES_PER_DAY
        for (edge in listOf(segment.startMinute + offset, segment.endMinute + offset)) {
            if (edge > moment.minute && edge <= horizon) points += edge
        }
    }
    return points.take(limit)
}
