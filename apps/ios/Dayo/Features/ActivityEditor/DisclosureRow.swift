import DayoUI
import SwiftUI

/// A Form row that leads somewhere else, with whatever it shows before the chevron.
struct DisclosureRow<Trailing: View>: View {
    @Environment(\.theme) private var theme
    let label: String
    let action: () -> Void
    @ViewBuilder var trailing: Trailing

    var body: some View {
        Button(action: action) {
            HStack(spacing: Spacing.md) {
                Text(label).foregroundStyle(theme.text)
                Spacer()
                trailing
                Image(systemName: "chevron.right")
                    .font(.footnote.weight(.semibold))
                    .foregroundStyle(theme.textTertiary)
            }
            .contentShape(.rect)
        }
    }
}

extension DisclosureRow where Trailing == EmptyView {
    init(_ label: String, action: @escaping () -> Void) {
        self.init(label: label, action: action) { EmptyView() }
    }
}
