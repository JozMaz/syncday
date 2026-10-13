import SyncdayCore
import SyncdayUI
import SwiftUI

/// A saved template: its name, how many plans and the hours they cover, and
/// the colours of the activities in it.
struct TemplateRow: View {
    @Environment(\.theme) private var theme
    let template: DayTemplate
    let activities: [Id: Activity]

    private var summary: String {
        let count = template.items.count
        guard let span = template.span else { return String(localized: "\(count) plans") }
        return String(localized: "\(count) plans · \(formatMinutes(span.start)) – \(formatMinutes(span.end))")
    }

    var body: some View {
        HStack(spacing: Spacing.md) {
            VStack(alignment: .leading, spacing: Spacing.xs) {
                Text(template.name).textVariant(.headline).foregroundStyle(theme.text)
                Text(summary).textVariant(.caption).foregroundStyle(theme.textSecondary)
            }
            Spacer(minLength: Spacing.sm)
            HStack(spacing: -4) {
                ForEach(Array(colors.prefix(4).enumerated()), id: \.offset) { _, color in
                    Circle()
                        .fill(Color(theme.ramp(color).base))
                        .frame(width: 12, height: 12)
                        .overlay(Circle().strokeBorder(theme.surface, lineWidth: 2))
                }
            }
            Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(theme.textTertiary)
        }
        .contentShape(.rect)
    }

    private var colors: [ColorKey] {
        var seen: [ColorKey] = []
        for item in template.items {
            if let color = activities[item.activityId]?.color, !seen.contains(color) { seen.append(color) }
        }
        return seen
    }
}
