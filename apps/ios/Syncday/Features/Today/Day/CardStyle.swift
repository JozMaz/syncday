import SyncdayCore
import SyncdayUI
import SwiftUI

/// How a card reads at a glance. A finished card steps back, an important one
/// steps forward, and the one happening now carries the live progress.
struct CardStyle {
    var background: Color
    var border: Color
    var borderWidth: CGFloat
    /// The shadow colour lifting the card off the page, if any.
    var glow: Color?
    var opacity: Double
    var struck: Bool
    /// The symbol after the title that says why the card looks the way it does.
    var badge: String?

    init(_ ramp: Ramp, priority: Priority, mark: MarkOutcome?, isNow: Bool) {
        if let mark {
            background = Color(ramp.soft)
            border = Color(ramp.border)
            borderWidth = 1
            glow = nil
            opacity = mark == .done ? 0.55 : 0.45
            struck = true
            // Done already shows as the filled tick; only a skip needs saying.
            badge = mark == .done ? nil : "arrow.uturn.forward.circle"
            return
        }
        let high = priority == .high
        background = high ? Color(ramp.base).opacity(0.2) : Color(ramp.soft)
        border = Color(high || isNow ? ramp.base : ramp.border)
        borderWidth = high ? 1.5 : 1
        glow = high || isNow ? Color(ramp.base) : nil
        opacity = 1
        struck = false
        badge = high ? "flag.fill" : nil
    }
}
