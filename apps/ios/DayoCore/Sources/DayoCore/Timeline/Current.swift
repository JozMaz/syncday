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

/// With nested blocks (a Meeting inside Work) the innermost one is what the user
/// is actually doing, so the latest-started candidate wins.
public func findCurrentSegment(_ segments: [DaySegment], _ moment: Moment) -> DaySegment? {
    var best: (segment: DaySegment, start: Int)?

    for segment in segments {
        let start = startAbs(segment, moment.date)
        let end = endAbs(segment, moment.date)
        if start > moment.minute || end <= moment.minute { continue }
        if best.map({ start > $0.start }) ?? true { best = (segment, start) }
    }
    return best?.segment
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
    public var next: DaySegment?
    public var progress: Double
    public var remainingMin: Int
    public var untilNextMin: Int?

    public init(
        current: DaySegment? = nil, next: DaySegment? = nil, progress: Double = 0,
        remainingMin: Int = 0, untilNextMin: Int? = nil
    ) {
        self.current = current
        self.next = next
        self.progress = progress
        self.remainingMin = remainingMin
        self.untilNextMin = untilNextMin
    }
}

/// Shared by the Today header card and every widget family.
public func buildNowSnapshot(_ segments: [DaySegment], _ moment: Moment) -> NowSnapshot {
    let current = findCurrentSegment(segments, moment)
    let next = findNextSegment(segments, moment)
    return NowSnapshot(
        current: current,
        next: next,
        progress: current.map { segmentProgress($0, moment) } ?? 0,
        remainingMin: current.map { minutesRemaining($0, moment) } ?? 0,
        untilNextMin: next.map { minutesUntil($0, moment) }
    )
}
