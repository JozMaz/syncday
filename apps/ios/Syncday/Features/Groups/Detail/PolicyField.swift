import SyncdayCore
import SwiftUI

/// Who may add events. Only the owner can move it; everyone else sees the state.
struct PolicyField: View {
    let policy: EventPolicy
    let editable: Bool
    let model: GroupDetailModel
    /// The choice just made, shown until the server's answer reaches the mirror.
    @State private var pending: EventPolicy?

    var body: some View {
        let policy = pending ?? policy
        Section {
            Picker("Who can add events", selection: Binding(get: { policy }, set: { choose($0) })) {
                ForEach(EventPolicy.allCases, id: \.self) { option in
                    Text(option.shortLabel).tag(option)
                }
            }
            .pickerStyle(.segmented)
            .labelsHidden()
            .disabled(!editable)
            .sensoryFeedback(.selection, trigger: policy)
        } header: {
            Text("Who can add events")
        } footer: {
            Text(policySummary(policy)).contentTransition(.opacity)
        }
        .themedRows()
    }

    private func choose(_ next: EventPolicy) {
        pending = next
        Task {
            await model.setPolicy(next)
            pending = nil
        }
    }
}

extension EventPolicy {
    var shortLabel: LocalizedStringKey {
        switch self {
        case .owner: "Only me"
        case .editors: "Chosen people"
        case .everyone: "Everyone"
        }
    }
}
