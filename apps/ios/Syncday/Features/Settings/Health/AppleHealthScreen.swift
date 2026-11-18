import SyncdayUI
import SwiftUI

/// What Syncday does with Apple Health, and the one switch for it.
struct AppleHealthScreen: View {
    var body: some View {
        Form {
            AppleHealthIntro()
            HealthStepsField(
                footer: "If steps stay at 0, open Apple Health, tap your picture, then Apps → Syncday, and allow Steps.",
                showsHeader: false
            )
            AppleHealthFacts()
        }
        .themedForm()
        .navigationTitle("Apple Health")
        .navigationBarTitleDisplayMode(.inline)
    }
}

/// Apple's icon with its name and a sentence on what turning it on does.
private struct AppleHealthIntro: View {
    @Environment(\.theme) private var theme

    var body: some View {
        Section {
            VStack(spacing: Spacing.sm) {
                AppleHealthIcon(size: 64)
                Text("Syncday works with Apple Health")
                    .textVariant(.headline)
                    .foregroundStyle(theme.text)
                Text("Turn this on and your step count from Apple Health fills in goals counted in steps on its own, with nothing to tap.")
                    .textVariant(.body)
                    .foregroundStyle(theme.textSecondary)
            }
            .multilineTextAlignment(.center)
            .frame(maxWidth: .infinity)
            .padding(.vertical, Spacing.sm)
        }
        .listRowBackground(Color.clear)
    }
}

/// Exactly what is read, and what never happens with it.
private struct AppleHealthFacts: View {
    var body: some View {
        Section("What Syncday reads") {
            fact("figure.walk", "Only your step count, for today and yesterday.")
            fact("pencil.slash", "Syncday never writes anything to Apple Health.")
            fact("person.2", "In a goal shared with a group, its members see your daily total.")
            fact("hand.raised", "Never used for advertising, never sold and never shared with third parties.")
        }
        .themedRows()
    }

    private func fact(_ symbol: String, _ text: LocalizedStringKey) -> some View {
        Label(text, systemImage: symbol)
    }
}
