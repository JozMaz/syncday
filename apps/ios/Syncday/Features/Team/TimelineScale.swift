import SyncdayCore

/// The part of the day the team view draws, and where a minute lands on it.
enum TimelineScale {
    static let from: Minutes = 7 * 60
    static let to: Minutes = 21 * 60
    static let hourMarks = [8, 10, 12, 14, 16, 18, 20]

    /// 0 at the left edge, 1 at the right; anything outside the window is pinned to it.
    static func position(_ minute: Minutes) -> Double {
        Double(min(to, max(from, minute)) - from) / Double(to - from)
    }
}
