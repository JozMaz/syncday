import SyncdayUI
import SwiftUI

enum MarkingMetrics {
    static let height: CGFloat = 56
}

/// Finishing something deserves a beat of intent, so the button fills under a
/// held finger and only marks it done once full. Letting go early drains it.
struct HoldToComplete: View {
    @Environment(\.theme) private var theme
    @State private var progress: CGFloat = 0
    @State private var pressing = false
    let ramp: Ramp
    let complete: () -> Void
    let skip: () -> Void

    private static let hold = 0.65

    var body: some View {
        HStack(spacing: Spacing.sm) {
            Label("Hold to complete", systemImage: "checkmark")
                .labelStyle(.compact)
                .textVariant(.headline)
                .foregroundStyle(Color(ramp.text))
                .frame(maxWidth: .infinity, minHeight: MarkingMetrics.height)
                .background(alignment: .leading) {
                    GeometryReader { proxy in
                        Color(ramp.base).opacity(0.4).frame(width: proxy.size.width * progress)
                    }
                }
                .background(Color(ramp.soft))
                .clipShape(.capsule)
                .overlay(Capsule().strokeBorder(Color(ramp.border)))
                .scaleEffect(pressing ? 0.97 : 1)
                .animation(.snappy, value: pressing)
                .onLongPressGesture(minimumDuration: Self.hold, perform: complete) { isPressing in
                    pressing = isPressing
                    withAnimation(isPressing ? .easeInOut(duration: Self.hold) : .smooth(duration: 0.2)) {
                        progress = isPressing ? 1 : 0
                    }
                }
                .sensoryFeedback(.impact(weight: .light), trigger: pressing) { _, now in now }
                .accessibilityElement(children: .combine)
                .accessibilityAddTraits(.isButton)
                .accessibilityAction(named: "Complete", complete)

            Button("Skip", action: skip)
                .textVariant(.callout)
                .foregroundStyle(theme.textSecondary)
                .frame(minHeight: MarkingMetrics.height)
                .padding(.horizontal, 18)
                .buttonStyle(.plain)
        }
    }
}
