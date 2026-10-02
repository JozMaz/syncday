import DayoCore
import DayoUI
import SwiftUI

struct PriorityField: View {
    @Environment(\.theme) private var theme
    @Binding var priority: Priority

    var body: some View {
        let high = priority == .high
        Toggle(isOn: Binding(get: { high }, set: { priority = $0 ? .high : .none })) {
            Label {
                Text("High priority")
            } icon: {
                Image(systemName: high ? "flag.fill" : "flag")
                    .foregroundStyle(high ? theme.accent : theme.textSecondary)
                    .contentTransition(.symbolEffect(.replace))
                    .symbolEffect(.bounce, value: high)
            }
        }
        .sensoryFeedback(.selection, trigger: priority)
    }
}
