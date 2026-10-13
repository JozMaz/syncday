import Foundation

/// A focus session in progress, with what it is about. It lives on the device
/// only: it is a stopwatch, not data. What it produced is recorded as a
/// `FocusSession` once it ends.
public struct RunningFocus: Codable, Hashable, Sendable {
    public var state: FocusState
    public var title: String
    public var symbol: String
    public var color: ColorKey
    public var activityId: Id?
    public var ruleId: Id?

    public init(state: FocusState, title: String, symbol: String, color: ColorKey, activityId: Id? = nil, ruleId: Id? = nil) {
        self.state = state
        self.title = title
        self.symbol = symbol
        self.color = color
        self.activityId = activityId
        self.ruleId = ruleId
    }

    public func with(_ state: FocusState) -> RunningFocus {
        var next = self
        next.state = state
        return next
    }

    public var isOnBreak: Bool {
        state.currentStep.phase != .focus
    }

    /// The symbol for the step under way: the activity's while focusing, a cup on a break.
    public var stepSymbol: String {
        isOnBreak ? "cup.and.saucer.fill" : symbol
    }

    /// Small capitals over the title on the Lock Screen, e.g. "FOCUS · 2 OF 4".
    public var stepLabel: String {
        let step = state.currentStep
        let label = switch step.phase {
        case .focus where state.config.isContinuous: String(localized: "Focus", comment: "Lock Screen timer label")
        case .focus:
            String(localized: "Focus · \(step.round) of \(state.config.rounds)", comment: "Lock Screen timer label: focus round 2 of 4")
        case .break: String(localized: "Break", comment: "Lock Screen timer label")
        case .longBreak: String(localized: "Long break", comment: "Lock Screen timer label")
        }
        return label.uppercased(with: .current)
    }

    /// Rounds fully behind; the one under way counts once its break begins.
    public var roundsDone: Int {
        let step = state.currentStep
        return step.phase == .focus ? step.round - 1 : step.round
    }
}
