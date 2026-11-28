package com.josh.syncday.core.team

import com.josh.syncday.core.domain.TimeSpan
import com.josh.syncday.core.time.MINUTES_PER_DAY
import com.josh.syncday.core.time.Minutes
import com.josh.syncday.core.timeline.Gap
import com.josh.syncday.core.timeline.GapOptions
import com.josh.syncday.core.timeline.findGaps

data class SlotOptions(
    val minMinutes: Int,
    val dayStart: Minutes = 480,
    val dayEnd: Minutes = 1080,
    /** Nothing earlier than this, e.g. now when looking at today. */
    val notBefore: Minutes = 0,
)

/** Stretches where every chosen person is free, long enough for the meeting. */
fun commonFreeSlots(busy: List<List<TimeSpan>>, options: SlotOptions): List<Gap> {
    val from = maxOf(options.dayStart, options.notBefore)
    val blocks = (listOf<TimeSpan>(Gap(0, from)) + busy.flatten() + Gap(options.dayEnd, MINUTES_PER_DAY))
        .sortedWith(compareBy({ it.startMinute }, { it.endMinute }))
    return findGaps(blocks, GapOptions(minMinutes = options.minMinutes)).filter { it.startMinute >= from && it.endMinute <= options.dayEnd }
}

/** The first round quarter hour from a minute, so today's first slot starts on a round time. */
fun nextQuarter(after: Minutes): Minutes = (after + 14) / 15 * 15
