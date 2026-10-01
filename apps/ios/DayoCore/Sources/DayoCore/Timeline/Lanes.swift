public struct LaidOutSegment: Hashable, Sendable {
    public var segment: DaySegment
    public var lane: Int
    public var laneCount: Int

    public init(segment: DaySegment, lane: Int, laneCount: Int) {
        self.segment = segment
        self.lane = lane
        self.laneCount = laneCount
    }
}

private func clusterize(_ segments: [DaySegment]) -> [[DaySegment]] {
    var clusters: [[DaySegment]] = []
    var current: [DaySegment] = []
    var clusterEnd = -1

    for segment in segments {
        if !current.isEmpty, segment.startMinute >= clusterEnd {
            clusters.append(current)
            current = []
            clusterEnd = -1
        }
        current.append(segment)
        clusterEnd = max(clusterEnd, segment.endMinute)
    }
    if !current.isEmpty { clusters.append(current) }
    return clusters
}

private func layoutCluster(_ cluster: [DaySegment]) -> [LaidOutSegment] {
    var laneEnds: [Minutes] = []
    let placed = cluster.map { segment in
        let lane = laneEnds.firstIndex { $0 <= segment.startMinute } ?? laneEnds.count
        if lane == laneEnds.count { laneEnds.append(segment.endMinute) } else { laneEnds[lane] = segment.endMinute }
        return (segment, lane)
    }
    return placed.map { LaidOutSegment(segment: $0.0, lane: $0.1, laneCount: laneEnds.count) }
}

public func assignLanes(_ segments: [DaySegment]) -> [LaidOutSegment] {
    clusterize(segments).flatMap(layoutCluster)
}

public func hasOverlaps(_ segments: [DaySegment]) -> Bool {
    assignLanes(segments).contains { $0.laneCount > 1 }
}
