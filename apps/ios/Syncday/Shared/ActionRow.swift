import SyncdayUI
import SwiftUI

/// A Form row that does something when tapped, with whatever it shows on the
/// trailing side and a chevron, like the system's own push rows.
struct ActionRow<Trailing: View>: View {
    @Environment(\.theme) private var theme
    @State private var taps = 0
    private let title: LocalizedStringKey
    private let showsChevron: Bool
    private let action: () -> Void
    private let trailing: Trailing

    init(
        _ title: LocalizedStringKey, showsChevron: Bool = true, action: @escaping () -> Void,
        @ViewBuilder trailing: () -> Trailing
    ) {
        self.title = title
        self.showsChevron = showsChevron
        self.action = action
        self.trailing = trailing()
    }

    var body: some View {
        Button {
            taps += 1
            action()
        } label: {
            HStack(spacing: Spacing.sm) {
                Text(title).foregroundStyle(theme.text)
                Spacer(minLength: Spacing.sm)
                trailing.foregroundStyle(theme.textSecondary)
                if showsChevron {
                    Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(theme.textTertiary)
                }
            }
            .contentShape(.rect)
        }
        .sensoryFeedback(.selection, trigger: taps)
    }
}

extension ActionRow where Trailing == Text {
    /// The common case: a value in secondary text before the chevron.
    init(_ title: LocalizedStringKey, detail: String, showsChevron: Bool = true, action: @escaping () -> Void) {
        self.init(title, showsChevron: showsChevron, action: action) { Text(detail) }
    }
}

extension ActionRow where Trailing == EmptyView {
    init(_ title: LocalizedStringKey, showsChevron: Bool = true, action: @escaping () -> Void) {
        self.init(title, showsChevron: showsChevron, action: action) { EmptyView() }
    }
}
