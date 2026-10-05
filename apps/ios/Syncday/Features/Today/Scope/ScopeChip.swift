import SyncdayCore
import SyncdayUI
import SwiftUI

struct ScopeChip: View {
    @Environment(\.theme) private var theme
    private let label: Text
    private let symbol: String?
    private let groupId: Id?
    private let selected: Bool
    private let select: () -> Void

    init(_ label: Text, symbol: String? = nil, groupId: Id? = nil, selected: Bool, select: @escaping () -> Void) {
        self.label = label
        self.symbol = symbol
        self.groupId = groupId
        self.selected = selected
        self.select = select
    }

    var body: some View {
        let tint = selected ? theme.onAccent : theme.text

        Button(action: select) {
            HStack(spacing: Spacing.xs) {
                if let groupId { GroupDot(groupId: groupId) }
                if let symbol {
                    Image(systemName: symbol).font(.system(size: 12, weight: .semibold)).symbolMotion(.bounce, trigger: selected)
                }
                label.textVariant(.callout).lineLimit(1)
            }
            .foregroundStyle(tint)
            .padding(.horizontal, 14)
            .padding(.vertical, Spacing.sm)
            .background(selected ? theme.accent : theme.surface, in: .capsule)
            .overlay(Capsule().strokeBorder(selected ? theme.accent : theme.separator))
            .animation(.smooth(duration: 0.2), value: selected)
        }
        .buttonStyle(.pressable)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}
