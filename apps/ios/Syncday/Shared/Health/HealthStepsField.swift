import SwiftUI

/// Apple Health's step count for goals counted in steps, instead of tapping.
/// One switch for all of them, in Settings and in a steps goal's editor.
struct HealthStepsField: View {
    @Environment(AppEnvironment.self) private var environment
    @State private var isOn = false
    let footer: LocalizedStringKey

    var body: some View {
        if HealthSteps.isAvailable {
            Section {
                Toggle("Count steps from Apple Health", isOn: Binding { isOn } set: { next in
                    isOn = next
                    if next {
                        Task { isOn = await environment.healthSteps.turnOn() }
                    } else {
                        environment.healthSteps.turnOff()
                    }
                })
                .accessibilityIdentifier("health-toggle")
            } header: {
                Text("Apple Health")
            } footer: {
                Text(footer)
            }
            .themedRows()
            .onAppear { isOn = environment.healthSteps.isOn }
        }
    }
}
