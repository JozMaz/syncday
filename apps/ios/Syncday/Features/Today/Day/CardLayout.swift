import CoreGraphics

enum CardLayout {
    static let railWidth: CGFloat = 54
    static let gapHeight: CGFloat = 34
    static let stripeWidth: CGFloat = 4
    static let checklistLineHeight: CGFloat = 20
    private static let minHeight: CGFloat = 56
    private static let maxHeight: CGFloat = 200
    /// Space the title and meta rows need before any checklist lines.
    private static let headerHeight: CGFloat = 52
    /// The line naming the group and who added the event.
    private static let sharedLineHeight: CGFloat = 18

    /// Softly proportional rather than linear: a 15-minute block stays readable
    /// and an 8-hour sleep block does not take over eight screens.
    static func height(minutes: Int) -> CGFloat {
        let scaled = minHeight + CGFloat(minutes - 30) * 0.35
        return min(maxHeight, max(minHeight, scaled)).rounded()
    }

    /// A card grows only as far as the lines it shows, so duration still drives
    /// the day's rhythm rather than the length of someone's list.
    static func height(minutes: Int, checklistLines lines: Int, shared: Bool) -> CGFloat {
        let extra = shared ? sharedLineHeight : 0
        let base = height(minutes: minutes) + extra
        guard lines > 0 else { return base }
        return max(base, headerHeight + CGFloat(lines) * checklistLineHeight + extra)
    }
}
