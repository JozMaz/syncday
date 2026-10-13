import SyncdayUI
import SwiftUI

/// Offered once on today to people who signed up before calendars came in;
/// newer accounts are asked during onboarding.
struct CalendarOffer: View {
    @Environment(CalendarFeed.self) private var feed
    @Environment(\.theme) private var theme
    @State private var busy = false
    @State private var blocked: SystemPermission?

    var body: some View {
        if !feed.hasAsked, !feed.isOn {
            VStack(alignment: .leading, spacing: Spacing.md) {
                HStack(spacing: Spacing.sm) {
                    Image(systemName: "calendar.badge.plus")
                        .font(.system(size: 20, weight: .semibold))
                        .foregroundStyle(theme.accent)
                        .symbolMotion(.bounce)
                    Text("See your calendar here")
                        .textVariant(.headline)
                        .foregroundStyle(theme.text)
                }
                Text("Meetings and birthdays from your iPhone's calendars, beside your plans. Read only, and never shared.")
                    .textVariant(.caption)
                    .foregroundStyle(theme.textSecondary)
                HStack(spacing: Spacing.md) {
                    Button(action: turnOn) {
                        Text("Show calendars")
                            .textVariant(.callout)
                            .foregroundStyle(theme.onAccent)
                            .padding(.horizontal, 14)
                            .padding(.vertical, Spacing.sm)
                            .background(theme.accent, in: .capsule)
                            .opacity(busy ? 0.6 : 1)
                    }
                    .buttonStyle(.pressable(feedback: .impact(weight: .medium)))
                    .disabled(busy)
                    .accessibilityIdentifier("calendar-offer-on")

                    Button("Not now") { withAnimation(.smooth) { feed.markAsked() } }
                        .textVariant(.callout)
                        .foregroundStyle(theme.textSecondary)
                        .buttonStyle(.plain)
                        .accessibilityIdentifier("calendar-offer-dismiss")
                }
            }
            .glassCard()
            .appear()
            .transition(.opacity.combined(with: .scale(scale: 0.97)))
            .permissionAlert($blocked)
        }
    }

    private func turnOn() {
        busy = true
        Task {
            let on = await feed.turnOn()
            busy = false
            if !on { blocked = .calendars }
        }
    }
}
