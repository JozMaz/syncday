import SyncdayUI
import SwiftUI

/// A scrolling onboarding step with its actions pinned above the home indicator.
struct OnboardingFrame<Content: View, Footer: View>: View {
    @Environment(\.theme) private var theme
    @ViewBuilder var content: Content
    @ViewBuilder var footer: Footer

    var body: some View {
        ScrollView {
            VStack(spacing: Spacing.xl) {
                content
            }
            .padding(Spacing.xl)
        }
        .scrollDismissesKeyboard(.interactively)
        .safeAreaInset(edge: .bottom, spacing: 0) {
            VStack(spacing: Spacing.sm) {
                footer
            }
            .padding(.horizontal, Spacing.xl)
            .padding(.vertical, Spacing.md)
            .background(theme.bg)
        }
        .background(theme.bg)
    }
}
