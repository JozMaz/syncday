import SyncdayCore
import SyncdayUI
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
                    .fontWeight(.semibold)
                    .foregroundStyle(high ? theme.accent : theme.textSecondary)
                    .contentTransition(.symbolEffect(.replace))
                    .symbolMotion(.bounce, trigger: high)
            }
        }
        .sensoryFeedback(.selection, trigger: priority)
    }
}
