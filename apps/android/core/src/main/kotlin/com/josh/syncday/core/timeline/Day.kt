package com.josh.syncday.core.timeline

import com.josh.syncday.core.domain.DaySegment
import com.josh.syncday.core.domain.MarkIndex
import com.josh.syncday.core.domain.MarkOutcome
import com.josh.syncday.core.domain.TimeSpan
import com.josh.syncday.core.domain.markOf
import com.josh.syncday.core.time.Minutes

/** What Today draws, in time order: plans, and the free time between them. */
sealed interface TimelineItem {
    val key: String
    val startMinute: Minutes

    data class Segment(val segment: DaySegment, val lane: Int, val laneCount: Int) : TimelineItem {
        override val key get() = segment.key
        override val startMinute get() = segment.startMinute
    }

    data class Calendar(val block: CalendarBlock) : TimelineItem {
        override val key get() = "cal:${block.id}"
        override val startMinute get() = block.startMinute
    }

    data class Free(val gap: Gap) : TimelineItem {
        override val key get() = "gap:${gap.startMinute}-${gap.endMinute}"
        override val startMinute get() = gap.startMinute
    }
}

/** Plans and the phone's calendar events in time order, with the free time that neither takes. */
fun buildDayTimeline(segments: List<DaySegment>, calendar: List<CalendarBlock> = emptyList(), options: GapOptions = GapOptions()): List<TimelineItem> {
    val busy: List<TimeSpan> = (segments + calendar).sortedBy { it.startMinute }
    val items = assignLanes(segments).map { TimelineItem.Segment(it.segment, it.lane, it.laneCount) } +
        calendar.map { TimelineItem.Calendar(it) } +
        findGaps(busy, options).map { TimelineItem.Free(it) }
    return items.sortedBy { it.startMinute }
}

data class Completion(val total: Int = 0, val done: Int = 0, val missed: Int = 0)

/** Counts occurrences, not segments: a block past midnight is still one event. */
fun completionOf(segments: List<DaySegment>, marks: MarkIndex): Completion {
    val seen = HashSet<String>()
    var total = 0
    var done = 0
    var missed = 0
    for (segment in segments) {
        if (!seen.add(segment.occurrenceKey)) continue
        total++
        when (marks.markOf(segment.ruleId, segment.occurrenceDate)) {
            MarkOutcome.done -> done++
            MarkOutcome.skipped -> missed++
            null -> Unit
        }
    }
    return Completion(total, done, missed)
}

fun isDayComplete(completion: Completion): Boolean =
    completion.total > 0 && completion.done > 0 && completion.done + completion.missed == completion.total
