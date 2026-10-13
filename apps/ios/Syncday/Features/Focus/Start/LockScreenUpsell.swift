import SyncdayCore
import SyncdayUI
import SwiftUI

/// On the free plan the timer stays in the app; this says what Pro adds to it.
struct LockScreenUpsell: View {
    @Environment(Router.self) private var router
    @Environment(\.theme) private var theme

    var body: some View {
        Button { router.present(.paywall(.liveActivity)) } label: {
            HStack(spacing: Spacing.sm) {
                Image(systemName: "lock.iphone").foregroundStyle(theme.accent)
                Text("Keep the timer on your Lock Screen and in the Dynamic Island")
                    .textVariant(.caption)
                    .foregroundStyle(theme.text)
                    .multilineTextAlignment(.leading)
                Spacer(minLength: 0)
                ProBadge()
            }
            .padding(.horizontal, Spacing.md)
            .padding(.vertical, Spacing.sm)
            .background(theme.surface, in: .rect(cornerRadius: Radius.md))
        }
        .buttonStyle(.pressable(feedback: .selection))
    }
}
