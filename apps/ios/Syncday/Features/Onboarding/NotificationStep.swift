import SyncdayCore
import SyncdayUI
import SwiftUI

/// Explains notifications once, after the calendar, and always goes on to
/// iOS's own prompt, where the choice is made. Without it someone new, with
/// nothing planned yet, would never be asked, and the morning nudge meant for
/// them could not reach them. A no moves on; Settings has it later.
struct NotificationStep: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(\.theme) private var theme
    @State private var isAsking = false
    let type: AccountType
    let onDone: () -> Void

    var body: some View {
        let ramp = theme.ramp(type.profile.color)
        OnboardingFrame {
            OnboardingHero(
                symbol: "bell.badge.fill", color: type.profile.color,
                title: "Stay on top of your day",
                message: "Syncday reminds you before your plans start, and on a morning with nothing planned it nudges you to plan the day."
            )
            VStack(alignment: .leading, spacing: Spacing.md) {
                ForEach(Array(Self.points.enumerated()), id: \.offset) { index, point in
                    FeatureLine(point.text, symbol: point.symbol, tint: Color(ramp.text)).appear(index: index, stagger: 0.08)
                }
            }
            .padding(Spacing.lg)
            .background(theme.surface, in: .rect(cornerRadius: Radius.xl))
        } footer: {
            FilledButton("Continue", isBusy: isAsking, action: ask)
                .accessibilityIdentifier("notifications-onboarding-on")
                .environment(\.theme, theme.accented(type.profile.color))
        }
    }

    private static let points: [(text: LocalizedStringKey, symbol: String)] = [
        ("A reminder before each plan starts", "bell.fill"),
        ("A morning nudge while the day is still empty", "sun.max.fill"),
        ("Invitations and announcements from your groups", "person.2.fill"),
        ("Quiet hours and every reminder can be changed in Settings", "moon.fill"),
    ]

    private func ask() {
        isAsking = true
        Task {
            if await SystemPermission.askForNotifications() == .granted {
                await environment.notifications.refresh()
                await PushRegistration.registerIfAllowed()
            }
            isAsking = false
            onDone()
        }
    }
}
