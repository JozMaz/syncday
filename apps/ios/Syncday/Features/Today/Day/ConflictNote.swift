import SyncdayUI
import SwiftUI

struct ConflictNote: View {
    @Environment(\.theme) private var theme
    let text: String?

    var body: some View {
        if let text {
            HStack(spacing: Spacing.xs) {
                Image(systemName: "exclamationmark.triangle.fill")
                    .font(.system(size: 11, weight: .semibold))
                    .symbolMotion(.bounce)
                Text(text).textVariant(.caption).lineLimit(1)
            }
            .foregroundStyle(theme.danger)
        }
    }
}

extension LabelStyle where Self == CompactLabelStyle {
    static var compact: CompactLabelStyle { CompactLabelStyle() }
}

struct CompactLabelStyle: LabelStyle {
    func makeBody(configuration: Configuration) -> some View {
        HStack(spacing: Spacing.xs) {
            configuration.icon.imageScale(.small)
            configuration.title
        }
    }
}
