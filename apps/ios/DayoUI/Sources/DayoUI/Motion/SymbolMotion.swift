import SwiftUI

/// The symbol animations the app uses, matching the old app's `Icon` effects.
public enum SymbolMotion: Sendable {
    /// Hops once, upwards.
    case bounce
    /// A quick scale up, for something that just arrived or got ticked.
    case pop
    /// Breathes for as long as it is shown, for things that are live.
    case pulse
    /// Fills layer by layer, back and forth, like water moving.
    case wave
}

extension View {
    /// Plays once when the symbol first shows, or again each time `trigger`
    /// changes when one is given. Pulse and wave keep going while `isActive`;
    /// an inactive bounce or pop stays still.
    public func symbolMotion(_ motion: SymbolMotion, isActive: Bool = true) -> some View {
        modifier(SymbolMotionModifier(motion: motion, isActive: isActive, trigger: Optional<Int>.none))
    }

    public func symbolMotion(_ motion: SymbolMotion, trigger: some Equatable) -> some View {
        modifier(SymbolMotionModifier(motion: motion, isActive: true, trigger: trigger))
    }
}

private struct SymbolMotionModifier<Trigger: Equatable>: ViewModifier {
    @State private var plays = 0
    let motion: SymbolMotion
    let isActive: Bool
    let trigger: Trigger?

    func body(content: Content) -> some View {
        switch motion {
        case .bounce:
            content
                .symbolEffect(.bounce.up, options: .nonRepeating, value: plays)
                .modifier(Plays(plays: $plays, isActive: isActive, trigger: trigger))
        case .pop:
            content
                .symbolEffect(.bounce.up.byLayer, options: .nonRepeating.speed(1.4), value: plays)
                .modifier(Plays(plays: $plays, isActive: isActive, trigger: trigger))
        case .pulse:
            content.symbolEffect(.pulse.wholeSymbol, options: .repeating, isActive: isActive)
        case .wave:
            content.symbolEffect(.variableColor.iterative.reversing, options: .repeating, isActive: isActive)
        }
    }
}

/// Counts a play on first appearance, or on each change of the trigger.
private struct Plays<Trigger: Equatable>: ViewModifier {
    @Binding var plays: Int
    let isActive: Bool
    let trigger: Trigger?

    func body(content: Content) -> some View {
        if let trigger {
            content.onChange(of: trigger) { if isActive { plays += 1 } }
        } else {
            content.onAppear { if isActive { plays += 1 } }
        }
    }
}
