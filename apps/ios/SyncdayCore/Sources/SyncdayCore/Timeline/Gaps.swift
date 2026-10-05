/// Anything with a start and an end, a day segment included.
public protocol TimeSpan {
    var startMinute: Minutes { get }
    var endMinute: Minutes { get }
}

public struct Gap: TimeSpan, Hashable, Sendable {
    public var startMinute: Minutes
    public var endMinute: Minutes

    public init(startMinute: Minutes, endMinute: Minutes) {
        self.startMinute = startMinute
        self.endMinute = endMinute
    }
}

extension DaySegment: TimeSpan {}

public func mergeCoverage(_ segments: [any TimeSpan]) -> [Gap] {
    var merged: [Gap] = []
    for segment in segments {
        if let last = merged.last, segment.startMinute <= last.endMinute {
            merged[merged.count - 1].endMinute = max(last.endMinute, segment.endMinute)
        } else {
            merged.append(Gap(startMinute: segment.startMinute, endMinute: segment.endMinute))
        }
    }
    return merged
}

public struct GapOptions: Hashable, Sendable {
    public var minMinutes: Int
    public var includeEdges: Bool

    public init(minMinutes: Int = 10, includeEdges: Bool = false) {
        self.minMinutes = minMinutes
        self.includeEdges = includeEdges
    }
}

public func findGaps(_ segments: [any TimeSpan], _ options: GapOptions = GapOptions()) -> [Gap] {
    let covered = mergeCoverage(segments)
    var gaps: [Gap] = []

    if options.includeEdges, let first = covered.first, first.startMinute > 0 {
        gaps.append(Gap(startMinute: 0, endMinute: first.startMinute))
    }

    for (current, next) in zip(covered, covered.dropFirst()) {
        gaps.append(Gap(startMinute: current.endMinute, endMinute: next.startMinute))
    }

    if options.includeEdges, let last = covered.last, last.endMinute < minutesPerDay {
        gaps.append(Gap(startMinute: last.endMinute, endMinute: minutesPerDay))
    }

    return gaps.filter { $0.endMinute - $0.startMinute >= options.minMinutes }
}
