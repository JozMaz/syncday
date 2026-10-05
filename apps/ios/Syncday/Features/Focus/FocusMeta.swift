import SyncdayCore
import Foundation

/// What a session is about, from whichever screen opened it.
struct FocusMeta: Hashable {
    var title: String
    var symbol: String
    var color: ColorKey
    var activityId: Id?
    var ruleId: Id?
    /// When the event it was started from ends, if it was started from one.
    var endsAt: Date?

    init(seed: FocusSeed?, activity: Activity?) {
        let title = seed?.title.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        self.title = title.isEmpty ? activity?.name ?? String(localized: "Focus") : title
        symbol = activity?.symbol ?? "scope"
        color = activity?.color ?? .coral
        activityId = activity?.id
        ruleId = seed?.ruleId
        endsAt = seed?.endsAt
    }

    func running(_ state: FocusState) -> RunningFocus {
        RunningFocus(state: state, title: title, symbol: symbol, color: color, activityId: activityId, ruleId: ruleId)
    }
}
