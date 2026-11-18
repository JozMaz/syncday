import SyncdayUI
import SwiftUI

/// Apple Health near the top of Settings, with Apple's icon and its name, so it
/// is plain that Syncday works with it before anything is switched on.
struct AppleHealthSection: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(\.theme) private var theme

    var body: some View {
        if HealthSteps.isAvailable {
            Section {
                NavigationLink {
                    AppleHealthScreen()
                } label: {
                    HStack(spacing: Spacing.sm) {
                        AppleHealthIcon(size: 29)
                        VStack(alignment: .leading, spacing: 2) {
                            Text("Apple Health").foregroundStyle(theme.text)
                            Text("Steps for your step goals")
                                .textVariant(.caption)
                                .foregroundStyle(theme.textSecondary)
                        }
                        Spacer(minLength: Spacing.sm)
                        Text(environment.healthSteps.isOn ? "On" : "Off").foregroundStyle(theme.textSecondary)
                    }
                }
                .accessibilityIdentifier("apple-health-row")
            } footer: {
                Text("Syncday works with Apple Health: it can read your step count to fill in goals counted in steps.")
            }
            .themedRows()
        }
    }
}
