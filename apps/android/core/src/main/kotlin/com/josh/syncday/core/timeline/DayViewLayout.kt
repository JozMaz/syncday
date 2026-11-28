package com.josh.syncday.core.timeline

import com.josh.syncday.core.domain.DaySegment
import com.josh.syncday.core.time.Minutes
import com.josh.syncday.core.time.floorDiv

/** A slice of one day drawn like a calendar: the event in the first column, its clashes beside it. */
data class DayViewLayout(val axis: Gap, val columns: Int, val placed: List<Placed>, val hours: List<Minutes>) {
    data class Placed(val segment: DaySegment, val column: Int)
}

fun dayViewLayout(focus: DaySegment, others: List<DaySegment>): DayViewLayout {
    val all = listOf(focus) + others
    val start = floorDiv(all.minOf { it.startMinute }, 60) * 60
    val end = -floorDiv(-all.maxOf { it.endMinute }, 60) * 60
    val lanes = assignLanes(others.sortedBy { it.startMinute })
    val otherColumns = maxOf(1, (lanes.maxOfOrNull { it.lane } ?: 0) + 1)
    val hoursSpanned = (end - start) / 60
    val step = maxOf(1, (hoursSpanned + 6) / 7) * 60
    return DayViewLayout(
        axis = Gap(start, end),
        columns = 1 + otherColumns,
        placed = listOf(DayViewLayout.Placed(focus, 0)) + lanes.map { DayViewLayout.Placed(it.segment, 1 + it.lane) },
        hours = (start..end step step).toList(),
    )
}
