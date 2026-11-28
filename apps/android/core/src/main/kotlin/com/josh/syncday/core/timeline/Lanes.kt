package com.josh.syncday.core.timeline

import com.josh.syncday.core.domain.DaySegment

data class LaidOutSegment(val segment: DaySegment, val lane: Int, val laneCount: Int)

private fun clusterize(segments: List<DaySegment>): List<List<DaySegment>> {
    val clusters = mutableListOf<List<DaySegment>>()
    var current = mutableListOf<DaySegment>()
    var clusterEnd = -1
    for (segment in segments) {
        if (current.isNotEmpty() && segment.startMinute >= clusterEnd) {
            clusters += current
            current = mutableListOf()
            clusterEnd = -1
        }
        current += segment
        clusterEnd = maxOf(clusterEnd, segment.endMinute)
    }
    if (current.isNotEmpty()) clusters += current
    return clusters
}

private fun layoutCluster(cluster: List<DaySegment>): List<LaidOutSegment> {
    val laneEnds = mutableListOf<Int>()
    val placed = cluster.map { segment ->
        val free = laneEnds.indexOfFirst { it <= segment.startMinute }
        val lane = if (free < 0) laneEnds.size else free
        if (lane == laneEnds.size) laneEnds += segment.endMinute else laneEnds[lane] = segment.endMinute
        segment to lane
    }
    return placed.map { LaidOutSegment(it.first, it.second, laneEnds.size) }
}

fun assignLanes(segments: List<DaySegment>): List<LaidOutSegment> = clusterize(segments).flatMap(::layoutCluster)

fun hasOverlaps(segments: List<DaySegment>): Boolean = assignLanes(segments).any { it.laneCount > 1 }
