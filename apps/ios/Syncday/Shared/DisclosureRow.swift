import SyncdayUI
import SwiftUI

/// A Form row that leads somewhere else, with whatever it shows before the
/// chevron. Disabled, it greys out and drops the chevron, since it leads nowhere.
struct DisclosureRow<Trailing: View>: View {
    @Environment(\.theme) private var theme
    @Environment(\.isEnabled) private var isEnabled
    let label: String
    let action: () -> Void
    @ViewBuilder var trailing: Trailing

    var body: some View {
        Button(action: action) {
            HStack(spacing: Spacing.md) {
                Text(label).foregroundStyle(isEnabled ? theme.text : theme.textSecondary)
                Spacer()
                trailing
                if isEnabled {
                    Image(systemName: "chevron.right")
                        .font(.footnote.weight(.semibold))
                        .foregroundStyle(theme.textTertiary)
                }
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
