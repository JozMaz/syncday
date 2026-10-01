public struct OverlapWindow: TimeSpan, Hashable, Sendable {
    public var startMinute: Minutes
    public var endMinute: Minutes
    public var minutes: Minutes

    public init(startMinute: Minutes, endMinute: Minutes, minutes: Minutes) {
        self.startMinute = startMinute
        self.endMinute = endMinute
        self.minutes = minutes
    }
}

/// The stretch two blocks share, or nil when they only touch or miss.
public func overlapWindow(_ a: any TimeSpan, _ b: any TimeSpan) -> OverlapWindow? {
    let startMinute = max(a.startMinute, b.startMinute)
    let endMinute = min(a.endMinute, b.endMinute)
    if endMinute <= startMinute { return nil }
    return OverlapWindow(startMinute: startMinute, endMinute: endMinute, minutes: endMinute - startMinute)
}

/// Overlapping or touching stretches folded into one, in time order.
public func mergeSpans(_ spans: [any TimeSpan]) -> [Gap] {
    mergeCoverage(spans.sorted { $0.startMinute < $1.startMinute })
}
