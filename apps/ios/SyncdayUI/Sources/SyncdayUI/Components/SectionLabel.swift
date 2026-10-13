import SwiftUI

/// The small upper-case heading over a group of cards outside a Form.
public struct SectionLabel: View {
    @Environment(\.theme) private var theme
    private let title: Text
    private let trailing: AnyView?

    public init(_ title: LocalizedStringKey) {
        self.title = Text(title)
        trailing = nil
    }

    /// A heading worked out in code, such as an account's name.
    public init(verbatim title: String) {
        self.title = Text(verbatim: title)
        trailing = nil
    }

    public init(_ title: LocalizedStringKey, @ViewBuilder trailing: () -> some View) {
        self.title = Text(title)
        self.trailing = AnyView(trailing())
    }

    public var body: some View {
        HStack {
            title.textCase(.uppercase).textVariant(.caption).foregroundStyle(theme.textTertiary)
            Spacer()
            trailing
        }
        .padding(.horizontal, Spacing.xs)
    }
}
