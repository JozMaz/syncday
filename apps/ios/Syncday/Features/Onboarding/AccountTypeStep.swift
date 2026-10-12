import SyncdayCore
import SyncdayUI
import SwiftUI

/// Choosing how the app will be used. It shapes what is pitched first and never
/// locks anything away.
struct AccountTypeStep: View {
    @Environment(\.theme) private var theme
    @Binding var selection: AccountType
    let isBusy: Bool
    var error: String?
    let onContinue: () -> Void

    var body: some View {
        OnboardingFrame {
            OnboardingHero(
                symbol: selection.profile.symbol, color: selection.profile.color,
                title: "How will you use Syncday?", message: "We'll tailor Syncday to how you plan. You can change this any time."
            )
            VStack(spacing: Spacing.md) {
                ForEach(Array(AccountType.allCases.enumerated()), id: \.element) { index, type in
                    AccountTypeCard(type: type, isSelected: type == selection) { selection = type }
                        .appear(index: index, stagger: 0.07)
                }
            }
            FormError(message: error)
        } footer: {
            FilledButton("Continue", isBusy: isBusy, action: onContinue)
                .environment(\.theme, theme.accented(selection.profile.color))
        }
        .animation(.smooth, value: selection)
    }
}
