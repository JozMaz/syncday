import DayoCore
import DayoUI
import SwiftUI

struct GroupKindPicker: View {
    @Environment(\.theme) private var theme
    let kind: GroupKind
    let onChange: (GroupKind) -> Void

    var body: some View {
        Section("What kind of group") {
            HStack(spacing: Spacing.sm) {
                ForEach(GroupKind.allCases, id: \.self) { option in
                    Button { onChange(option) } label: { tile(option) }
                        .buttonStyle(.pressable)
                        .accessibilityAddTraits(option == kind ? .isSelected : [])
                }
            }
            .sensoryFeedback(.selection, trigger: kind)
            .cardRow()
        }
    }

    private func tile(_ option: GroupKind) -> some View {
        let ramp = theme.ramp(option.profile.color)
        let selected = option == kind
        return VStack(spacing: Spacing.sm) {
            Image(systemName: option.profile.symbol)
                .font(.system(size: 18))
                .foregroundStyle(Color(selected ? ramp.onBase : ramp.text))
                .symbolEffect(.bounce, value: selected)
                .frame(width: 40, height: 40)
                .background(Color(selected ? ramp.base : ramp.soft), in: .circle)
            Text(option.title).textVariant(.callout).foregroundStyle(selected ? Color(ramp.text) : theme.text)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, Spacing.lg)
        .background(selected ? Color(ramp.soft) : theme.surface, in: .rect(cornerRadius: Radius.lg))
        .overlay {
            RoundedRectangle(cornerRadius: Radius.lg)
                .strokeBorder(selected ? Color(ramp.base) : theme.separator, lineWidth: selected ? 2 : 1)
        }
    }
}
