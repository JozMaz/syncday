import SyncdayCore
import SyncdayUI
import SwiftUI

/// Who may add events, spelled out rather than squeezed into a switch.
struct PolicyChoice: View {
    @Environment(\.theme) private var theme
    @Binding var policy: EventPolicy

    private static let order: [EventPolicy] = [.everyone, .editors, .owner]

    var body: some View {
        Section {
            ForEach(Self.order, id: \.self) { option in
                Button { policy = option } label: { row(option) }
                    .tint(theme.text)
                    .accessibilityAddTraits(option == policy ? .isSelected : [])
                    .sensoryFeedback(.selection, trigger: option == policy) { _, chosen in chosen }
            }
        } header: {
            Text("Who can add events")
        } footer: {
            Text("You can change this later in the group.")
        }
        .themedRows()
    }

    private func row(_ option: EventPolicy) -> some View {
        let selected = option == policy
        return HStack(spacing: Spacing.md) {
            Image(systemName: option.symbol).font(.system(size: 18)).foregroundStyle(theme.accentText).frame(width: 32)
            VStack(alignment: .leading, spacing: Spacing.xs) {
                Text(option.choiceTitle).textVariant(.headline).foregroundStyle(theme.text)
                Text(option.choiceBody).textVariant(.caption).foregroundStyle(theme.textSecondary)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            Image(systemName: selected ? "checkmark.circle.fill" : "circle")
                .font(.system(size: 22))
                .foregroundStyle(selected ? theme.accent : theme.textTertiary)
                .contentTransition(.symbolEffect(.replace))
        }
        .padding(.vertical, Spacing.xs)
    }
}

private extension EventPolicy {
    var symbol: String {
        switch self {
        case .everyone: "person.3.fill"
        case .editors: "person.badge.key.fill"
        case .owner: "crown.fill"
        }
    }

    var choiceTitle: LocalizedStringKey {
        switch self {
        case .everyone: "Everyone plans together"
        case .editors: "Chosen people plan"
        case .owner: "Only I plan"
        }
    }

    var choiceBody: LocalizedStringKey {
        switch self {
        case .everyone: "Anyone in the group can add and change events."
        case .editors: "You and the people you make editors add events; others follow along."
        case .owner: "You set the schedule; everyone else sees it and answers."
        }
    }
}
