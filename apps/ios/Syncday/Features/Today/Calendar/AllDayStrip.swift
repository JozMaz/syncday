import SyncdayCore
import SyncdayUI
import SwiftUI

/// The day's all-day calendar events, such as birthdays and holidays, as a
/// row of chips above the hours, since they have no place on them.
struct AllDayStrip: View {
    let events: [CalendarAllDay]

    var body: some View {
        if !events.isEmpty {
            ScrollView(.horizontal) {
                HStack(spacing: Spacing.sm) {
                    ForEach(events) { AllDayChip(event: $0) }
                }
                .padding(.horizontal, Spacing.lg)
            }
            .scrollIndicators(.hidden)
            .padding(.horizontal, -Spacing.lg)
            .transition(.opacity.combined(with: .move(edge: .top)))
            .accessibilityIdentifier("all-day-strip")
        }
    }
}

private struct AllDayChip: View {
    @Environment(\.theme) private var theme
    @Environment(\.openURL) private var openURL
    let event: CalendarAllDay

    var body: some View {
        let tint = Color(calendarHex: event.colorHex)
        Button {
            if let url = CalendarLink.url(at: event.startsAt) { openURL(url) }
        } label: {
            HStack(spacing: Spacing.xs + 2) {
                if event.isBirthday {
                    Image(systemName: "gift.fill").font(.system(size: 12, weight: .semibold)).foregroundStyle(tint)
                } else {
                    Circle().fill(tint).frame(width: 8, height: 8)
                }
                Text(event.title).textVariant(.callout).foregroundStyle(theme.text).lineLimit(1)
            }
            .padding(.horizontal, Spacing.md)
            .padding(.vertical, Spacing.sm)
            .frame(maxWidth: 260)
            .background(tint.opacity(0.12), in: .capsule)
            .overlay(Capsule().strokeBorder(tint.opacity(0.3), lineWidth: 1))
        }
        .buttonStyle(.pressable(feedback: .selection))
        .accessibilityLabel(Text("\(event.title), all day, \(event.calendarName)"))
        .accessibilityHint(Text("Opens in Calendar"))
    }
}
