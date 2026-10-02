import DayoUI
import SwiftUI

/// Done fills the bar in the event's colour; skipped only outlines it.
struct MarkedState: View {
    @Environment(\.theme) private var theme
    let ramp: Ramp
    let done: Bool
    let undo: () -> Void

    var body: some View {
        HStack(spacing: Spacing.sm) {
            Label(done ? "Done" : "Skipped", systemImage: done ? "checkmark.circle.fill" : "forward.end.fill")
                .labelStyle(.compact)
                .textVariant(.headline)
                .foregroundStyle(Color(done ? ramp.onBase : ramp.text))
                .symbolEffect(.bounce, options: .nonRepeating)
                .frame(maxWidth: .infinity, minHeight: MarkingMetrics.height)
                .background(done ? Color(ramp.base) : .clear, in: .capsule)
                .overlay(Capsule().strokeBorder(Color(done ? ramp.base : ramp.border)))

            Button("Undo", action: undo)
                .textVariant(.callout)
                .foregroundStyle(theme.textSecondary)
                .frame(minHeight: MarkingMetrics.height)
                .padding(.horizontal, 18)
                .buttonStyle(.plain)
        }
    }
}
