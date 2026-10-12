import SyncdayCore
import SyncdayUI
import SwiftUI

/// Read-only on the day view: ticking here would fight the card's own tap. The
/// boxes are interactive in the event's detail instead.
struct CardChecklist: View {
    @Environment(\.theme) private var theme
    let preview: ChecklistPreview
    /// A line shared by a series is ticked per day, so the day decides.
    let date: LocalDate
    let tint: Color

    var body: some View {
        if !preview.shown.isEmpty || preview.hidden > 0 {
            VStack(alignment: .leading, spacing: 0) {
                ForEach(preview.shown) { item in
                    line(item, done: item.isDone(on: date))
                }
                if preview.hidden > 0 {
                    Text("+\(preview.hidden) more")
                        .font(.caption2.weight(.medium))
                        .foregroundStyle(theme.textTertiary)
                }
            }
            .allowsHitTesting(false)
        }
    }

    private func line(_ item: ChecklistItem, done: Bool) -> some View {
        HStack(spacing: Spacing.sm) {
            Image(systemName: done ? "checkmark.circle.fill" : "circle")
                .font(.system(size: 13))
                .foregroundStyle(done ? tint : theme.textTertiary)
            Text(item.text)
                .font(.caption2.weight(.medium))
                .strikethrough(done)
                .foregroundStyle(done ? theme.textTertiary : theme.textSecondary)
                .lineLimit(1)
        }
        .padding(.leading, CGFloat(item.level) * Spacing.md)
        .frame(height: CardLayout.checklistLineHeight)
    }
}
