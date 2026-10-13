import SyncdayCore
import SyncdayUI
import SwiftUI

/// An event from the iPhone's calendar: quieter than a plan, in its calendar's
/// colour, and opened in Calendar, where it belongs.
struct CalendarEventRow: View {
    @Environment(\.theme) private var theme
    @Environment(\.openURL) private var openURL
    let block: CalendarBlock
    let date: LocalDate
    let planAfter: () -> Void

    private var duration: Int { block.endMinute - block.startMinute }

    var body: some View {
        let tint = Color(calendarHex: block.colorHex)
        let shape = RoundedRectangle(cornerRadius: Radius.lg)
        HStack(alignment: .top, spacing: Spacing.sm) {
            TimeRail(
                start: block.startMinute, end: block.endMinute, startFaded: block.startsAt < toInstant(date, 0, in: .current),
                endFaded: block.endMinute == 1440, tint: tint
            )
            Button(action: open) {
                HStack(spacing: 0) {
                    Rectangle().fill(tint.opacity(0.7)).frame(width: CardLayout.stripeWidth)
                    VStack(alignment: .leading, spacing: Spacing.xs) {
                        Text(block.title)
                            .textVariant(.headline)
                            .foregroundStyle(theme.text)
                            .lineLimit(2)
                        HStack(spacing: Spacing.xs) {
                            Image(systemName: "calendar").font(.system(size: 11, weight: .semibold)).foregroundStyle(tint)
                            Text(block.calendarName).lineLimit(1)
                            Text(verbatim: "·")
                            Text(formatDuration(duration)).fixedSize()
                        }
                        .textVariant(.caption)
                        .foregroundStyle(theme.textSecondary)
                    }
                    .padding(Spacing.md)
                    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
                }
                .background(tint.opacity(0.1))
                .background(theme.surface)
                .clipShape(shape)
                .overlay(shape.strokeBorder(tint.opacity(0.25), style: StrokeStyle(lineWidth: 1, dash: [4, 3])))
                .contentShape(.contextMenuPreview, shape)
            }
            .buttonStyle(.pressable(feedback: .impact(weight: .light)))
            .contextMenu {
                Button("Open in Calendar", systemImage: "calendar", action: open)
                if block.endMinute < 1440 {
                    Button("Plan something after", systemImage: "plus", action: planAfter)
                }
            }
            .accessibilityElement(children: .combine)
            .accessibilityLabel(Text("\(block.title), \(formatMinutes(block.startMinute)) to \(formatMinutes(block.endMinute)), \(block.calendarName)"))
            .accessibilityHint(Text("Opens in Calendar"))
            .accessibilityIdentifier("calendar-event")
        }
        .frame(minHeight: CardLayout.height(minutes: duration))
    }

    private func open() {
        if let url = CalendarLink.url(at: block.startsAt) { openURL(url) }
    }
}
