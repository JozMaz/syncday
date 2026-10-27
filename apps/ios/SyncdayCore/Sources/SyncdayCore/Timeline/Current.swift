public struct Moment: Hashable, Sendable {
    public var date: LocalDate
    public var minute: Minutes

    public init(date: LocalDate, minute: Minutes) {
        self.date = date
        self.minute = minute
    }
}

private func startAbs(_ segment: DaySegment, _ reference: LocalDate) -> Int {
    reference.days(to: segment.date) * minutesPerDay + segment.startMinute
}

private func endAbs(_ segment: DaySegment, _ reference: LocalDate) -> Int {
    reference.days(to: segment.date) * minutesPerDay + segment.endMinute
}

/// Everything under way at `moment`. With nested blocks (a Meeting inside
/// Work) the innermost one is what the user is actually doing, so the
/// latest-started comes first; blocks that started together keep their order.
public func findRunningSegments(_ segments: [DaySegment], _ moment: Moment) -> [DaySegment] {
    segments.enumerated()
        .compactMap { index, segment -> (segment: DaySegment, start: Int, index: Int)? in
            let start = startAbs(segment, moment.date)
            guard start <= moment.minute, endAbs(segment, moment.date) > moment.minute else { return nil }
            return (segment, start, index)
        }
        .sorted { $0.start != $1.start ? $0.start > $1.start : $0.index < $1.index }
        .map(\.segment)
}

public func findCurrentSegment(_ segments: [DaySegment], _ moment: Moment) -> DaySegment? {
    findRunningSegments(segments, moment).first
}

public func findNextSegment(_ segments: [DaySegment], _ moment: Moment) -> DaySegment? {
    var best: (segment: DaySegment, start: Int)?

    for segment in segments {
        let start = startAbs(segment, moment.date)
        if start <= moment.minute || best.map({ start >= $0.start }) ?? false { continue }
        best = (segment, start)
    }
    return best?.segment
}

public func segmentProgress(_ segment: DaySegment, _ moment: Moment) -> Double {
    let start = startAbs(segment, moment.date)
    let end = endAbs(segment, moment.date)
    if end <= start { return 0 }
    return min(1, max(0, Double(moment.minute - start) / Double(end - start)))
}

public func minutesRemaining(_ segment: DaySegment, _ moment: Moment) -> Int {
    max(0, endAbs(segment, moment.date) - moment.minute)
}

public func minutesUntil(_ segment: DaySegment, _ moment: Moment) -> Int {
    max(0, startAbs(segment, moment.date) - moment.minute)
}

public struct NowSnapshot: Hashable, Sendable {
    public var current: DaySegment?
    /// Everything under way, `current` first.
    public var running: [DaySegment]
    public var next: DaySegment?
    public var progress: Double
    public var remainingMin: Int
    public var untilNextMin: Int?

    public init(
        current: DaySegment? = nil, running: [DaySegment]? = nil, next: DaySegment? = nil, progress: Double = 0,
        remainingMin: Int = 0, untilNextMin: Int? = nil
    ) {
        self.current = current
        self.running = running ?? current.map { [$0] } ?? []
        self.next = next
        self.progress = progress
        self.remainingMin = remainingMin
        self.untilNextMin = untilNextMin
    }

    /// The same moment with another block under way in front, for when the user picks it.
    public func focused(on segment: DaySegment, at moment: Moment) -> NowSnapshot {
        var copy = self
        copy.current = segment
        copy.running = [segment] + running.filter { $0.key != segment.key }
        copy.progress = segmentProgress(segment, moment)
        copy.remainingMin = minutesRemaining(segment, moment)
        return copy
    }
}

/// Shared by the Today header card and every widget family.
public func buildNowSnapshot(_ segments: [DaySegment], _ moment: Moment) -> NowSnapshot {
    let running = findRunningSegments(segments, moment)
    let current = running.first
    let next = findNextSegment(segments, moment)
    return NowSnapshot(
        current: current,
        running: running,
        next: next,
        progress: current.map { segmentProgress($0, moment) } ?? 0,
        remainingMin: current.map { minutesRemaining($0, moment) } ?? 0,
        untilNextMin: next.map { minutesUntil($0, moment) }
    )
}
