import SyncdayCore
import SwiftUI

/// For a goal counted in steps: take the count from Apple Health instead of tapping.
struct HealthStepsField: View {
    @Environment(AppEnvironment.self) private var environment
    @State private var isOn = false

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
            } header: {
                Text("Apple Health")
            } footer: {
                Text("Steps come from the Health app on this iPhone and update on their own. If they stay at 0, open Health, tap your picture, then Apps → Syncday, and allow Steps. People you share this goal with see your total.")
            }
            .themedRows()
            .onAppear { isOn = environment.healthSteps.isOn }
        }
    }
}
