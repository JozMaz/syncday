import SwiftUI

/// The small upper-case heading over a group of cards outside a Form.
public struct SectionLabel: View {
    @Environment(\.theme) private var theme
    private let title: LocalizedStringKey
    private let trailing: AnyView?

    public init(_ title: LocalizedStringKey) {
        self.title = title
        trailing = nil
    }

    public init(_ title: LocalizedStringKey, @ViewBuilder trailing: () -> some View) {
        self.title = title
        self.trailing = AnyView(trailing())
    }

    public var body: some View {
        HStack {
            Text(title).textCase(.uppercase).textVariant(.caption).foregroundStyle(theme.textTertiary)
            Spacer()
            trailing
        }
        .padding(.horizontal, Spacing.xs)
    }
}
