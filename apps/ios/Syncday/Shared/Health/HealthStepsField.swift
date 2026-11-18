import SyncdayUI
import SwiftUI

/// Apple Health's step count for goals counted in steps, instead of tapping.
/// One switch for all of them, on the Apple Health screen in Settings and in a
/// steps goal's editor.
struct HealthStepsField: View {
    @Environment(AppEnvironment.self) private var environment
    @State private var isTurningOn = false
    let footer: LocalizedStringKey
    /// Off where the screen above already shows Apple Health with its icon.
    var showsHeader = true

    var body: some View {
        if HealthSteps.isAvailable {
            Section {
                Toggle("Count steps from Apple Health", isOn: Binding {
                    environment.healthSteps.isOn || isTurningOn
                } set: { next in
                    if next {
                        isTurningOn = true
                        Task {
                            _ = await environment.healthSteps.turnOn()
                            isTurningOn = false
                        }
                    } else {
                        environment.healthSteps.turnOff()
                    }
                })
                .accessibilityIdentifier("health-toggle")
            } header: {
                if showsHeader {
                    HStack(spacing: Spacing.xs) {
                        AppleHealthIcon(size: 20)
                        Text("Apple Health")
                    }
                }
            } footer: {
                Text(footer)
            }
            .themedRows()
        }
    }
}
