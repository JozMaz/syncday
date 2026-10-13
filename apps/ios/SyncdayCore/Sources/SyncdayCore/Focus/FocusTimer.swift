import Foundation

/// What a Live Activity shows for a running focus session. Codable so it can
/// cross into the widget extension as an activity's content state.
public struct FocusTimer: Codable, Hashable, Sendable {
    public var title: String
    /// Small line above the title, e.g. "FOCUS · 2 OF 4".
    public var label: String
    public var symbol: String
    public var color: ColorKey
    public var startsAt: Date
    public var endsAt: Date
    /// Shown instead of the running clock while paused.
    public var pausedLabel: String?

    public init(
        title: String, label: String, symbol: String, color: ColorKey, startsAt: Date, endsAt: Date, pausedLabel: String? = nil
    ) {
        self.title = title
        self.label = label
        self.symbol = symbol
        self.color = color
        self.startsAt = startsAt
        self.endsAt = endsAt
        self.pausedLabel = pausedLabel
    }
}

extension RunningFocus {
    public var timer: FocusTimer {
        FocusTimer(
            title: title,
            label: stepLabel,
            symbol: stepSymbol,
            color: color,
            startsAt: state.stepStartedAt,
            endsAt: state.stepEndsAt,
            pausedLabel: state.pausedRemaining.map { String(localized: "Paused · \(formatClock($0))", comment: "Lock Screen timer while paused, with the time left") }
        )
    }
}
