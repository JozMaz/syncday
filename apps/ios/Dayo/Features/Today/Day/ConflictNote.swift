import DayoUI
import SwiftUI

struct ConflictNote: View {
    @Environment(\.theme) private var theme
    let text: String?

    var body: some View {
        if let text {
            Label {
                Text(text)
            } icon: {
                Image(systemName: "exclamationmark.triangle.fill").symbolMotion(.bounce)
            }
                .labelStyle(.compact)
                .textVariant(.caption)
                .foregroundStyle(theme.danger)
                .lineLimit(1)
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
