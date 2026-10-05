import SwiftUI

/// One benefit: an icon, a line of text, and a PRO pill when it is a paid one.
public struct FeatureLine: View {
    @Environment(\.theme) private var theme
    private let symbol: String
    private let text: LocalizedStringKey
    private let tint: Color
    private let pro: Bool

    public init(_ text: LocalizedStringKey, symbol: String, tint: Color, pro: Bool = false) {
        self.symbol = symbol
        self.text = text
        self.tint = tint
        self.pro = pro
    }

    public var body: some View {
        HStack(spacing: Spacing.sm) {
            Image(systemName: symbol).font(.system(size: 14, weight: .semibold)).foregroundStyle(tint).frame(width: 20)
            Text(text).textVariant(.callout).foregroundStyle(theme.text).frame(maxWidth: .infinity, alignment: .leading)
            if pro { ProBadge() }
        }
    }
}
