import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// Yesterday's unfinished events, offered a place in today's free time.
struct RolloverBanner: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Entitlements.self) private var entitlements
    @Environment(\.theme) private var theme
    @AppStorage("rollover.dismissed") private var dismissedDay = ""
    @State private var busy = false
    let today: LocalDate
    let unfinished: [DaySegment]

    private var yesterday: LocalDate { today.adding(days: -1) }

    var body: some View {
        if entitlements.can(.smartPlanning), !unfinished.isEmpty, dismissedDay != yesterday.description {
            VStack(alignment: .leading, spacing: Spacing.md) {
                HStack(spacing: Spacing.sm) {
                    Image(systemName: "arrow.uturn.forward.circle.fill")
                        .font(.system(size: 20, weight: .semibold))
                        .foregroundStyle(theme.accent)
                        .symbolMotion(.bounce)
                    Text("\(unfinished.count) unfinished from yesterday")
                        .textVariant(.headline)
                        .foregroundStyle(theme.text)
                        .contentTransition(.numericText())
                }
                Text("Move them into free time today? Yesterday keeps them as missed.")
                    .textVariant(.caption)
                    .foregroundStyle(theme.textSecondary)
                actions
            }
            .glassCard()
            .appear()
            .transition(.opacity.combined(with: .scale(scale: 0.97)))
        }
    }

    private var actions: some View {
        HStack(spacing: Spacing.md) {
            Button { Task { await move() } } label: {
                Text("Move to today")
                    .textVariant(.callout)
                    .foregroundStyle(theme.onAccent)
                    .padding(.horizontal, 14)
                    .padding(.vertical, Spacing.sm)
                    .background(theme.accent, in: .capsule)
                    .opacity(busy ? 0.6 : 1)
            }
            .buttonStyle(.pressable(feedback: .impact(weight: .medium)))
            .disabled(busy)

            Button("Not now") { withAnimation(.smooth) { dismissedDay = yesterday.description } }
                .textVariant(.callout)
                .foregroundStyle(theme.textSecondary)
                .buttonStyle(.plain)
                .sensoryFeedback(.selection, trigger: dismissedDay)
        }
    }

    private func move() async {
        busy = true
        defer { busy = false }
        let now = Moment(date: SyncdayCore.today(in: .current), minute: minuteOfDay(in: .current))
        _ = try? await PlanningRepository(environment.database).carryOver(from: yesterday, to: today, now: now)
    }
}
