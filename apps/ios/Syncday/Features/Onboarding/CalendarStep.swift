import SyncdayCore
import SyncdayUI
import SwiftUI

/// Explains the iPhone's calendars once, before Pro, and always goes on to
/// iOS's own prompt, where the choice is made. After a yes, the calendars can
/// be picked right here; a no moves on, and Settings has it later.
struct CalendarStep: View {
    @Environment(CalendarFeed.self) private var feed
    @Environment(\.theme) private var theme
    @State private var isAsking = false
    let type: AccountType
    let onDone: () -> Void

    var body: some View {
        let ramp = theme.ramp(type.profile.color)
        OnboardingFrame {
            OnboardingHero(
                symbol: feed.isShowing ? "checkmark" : "calendar", color: type.profile.color,
                title: feed.isShowing ? "Choose your calendars" : "Bring in your calendar",
                message: feed.isShowing
                    ? "Tap a calendar to hide it from Today. You can change this any time in Settings."
                    : "See meetings, appointments and birthdays from your iPhone's calendars right beside your plans."
            )
            if feed.isShowing {
                CalendarStepChoices()
            } else {
                VStack(alignment: .leading, spacing: Spacing.md) {
                    ForEach(Array(Self.points.enumerated()), id: \.offset) { index, point in
                        FeatureLine(point.text, symbol: point.symbol, tint: Color(ramp.text)).appear(index: index, stagger: 0.08)
                    }
                }
                .padding(Spacing.lg)
                .background(theme.surface, in: .rect(cornerRadius: Radius.xl))
            }
        } footer: {
            Group {
                if feed.isShowing {
                    FilledButton("Continue", action: onDone)
                } else {
                    FilledButton("Continue", isBusy: isAsking, action: ask)
                        .accessibilityIdentifier("calendar-onboarding-on")
                }
            }
            .environment(\.theme, theme.accented(type.profile.color))
        }
        .animation(.smooth, value: feed.isShowing)
    }

    private static let points: [(text: LocalizedStringKey, symbol: String)] = [
        ("Events sit beside your plans in Today", "calendar.day.timeline.left"),
        ("Birthdays and all-day events at the top", "gift.fill"),
        ("Free time is counted around your meetings", "clock.fill"),
        ("Read only, stays on this iPhone, never shared", "lock.fill"),
    ]

    private func ask() {
        isAsking = true
        Task {
            let answer = await feed.turnOn()
            isAsking = false
            if answer != .granted { onDone() }
        }
    }
}

private struct CalendarStepChoices: View {
    @Environment(CalendarFeed.self) private var feed
    @Environment(\.theme) private var theme

    var body: some View {
        if feed.choices.isEmpty {
            Text("There are no calendars on this iPhone yet. Ones you add later will show up here and in Settings.")
                .textVariant(.callout)
                .foregroundStyle(theme.textSecondary)
                .multilineTextAlignment(.center)
        } else {
            VStack(spacing: Spacing.lg) {
                let accounts = accountsInOrder(feed.choices)
                ForEach(accounts, id: \.key) { account, choices in
                    VStack(alignment: .leading, spacing: Spacing.xs) {
                        SectionLabel(verbatim: account.isEmpty ? String(localized: "On my iPhone") : account)
                            .padding(.leading, Spacing.lg)
                        OnboardingCard {
                            ForEach(choices) { choice in
                                CalendarChoiceRow(choice: choice) { feed.setShown(choice.id, !choice.isShown) }
                            }
                        }
                    }
                }
            }
        }
    }
}
