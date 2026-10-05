import SyncdayCore
import SyncdayData
import SyncdayUI
import Foundation

/// What the editor holds while the person types, before anything is saved.
struct ActivityForm: Equatable {
    /// New activities start an hour long; the event editor sets the real length per plan.
    static let defaultDurationMin: DurationMinutes = 60

    var name = ""
    var symbol = SymbolCatalogue.defaultSymbol
    var color: ColorKey = .blue

    init() {}

    init(_ activity: Activity) {
        name = activity.name
        symbol = activity.symbol
        color = activity.color
    }

    var trimmedName: String { name.trimmingCharacters(in: .whitespacesAndNewlines) }

    var draft: ActivityDraft {
        ActivityDraft(name: trimmedName, symbol: symbol, color: color, defaultDurationMin: Self.defaultDurationMin)
    }
}
