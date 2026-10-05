import SwiftUI

public struct ProBadge: View {
    @Environment(\.theme) private var theme

    public init() {}

    public var body: some View {
        HStack(spacing: 3) {
            Image(systemName: "crown.fill").font(.system(size: 10, weight: .semibold))
            Text("PRO").font(.caption2.weight(.bold))
        }
        .foregroundStyle(theme.accentText)
        .padding(.horizontal, 7)
        .padding(.vertical, 2)
        .background(theme.accentSoft, in: .capsule)
    }
}
