import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// What the group has on today, each plan a tap away from its detail.
struct GroupToday: View {
    @Environment(Router.self) private var router
    @Environment(\.theme) private var theme
    let day: GroupDay

    var body: some View {
        Section("Today in the group") {
            if day.plans.isEmpty {
                HStack(spacing: Spacing.sm) {
                    Image(systemName: "sun.max").font(.system(size: 16)).foregroundStyle(theme.textTertiary)
                    Text("Nothing planned for today.").textVariant(.callout).foregroundStyle(theme.textSecondary)
                }
            }
            ForEach(day.plans, id: \.key) { plan in
                Button { router.present(.event(ruleId: plan.ruleId, date: plan.date)) } label: {
                    PlanRow(plan: plan, activity: day.activities[plan.activityId])
                }
                .tint(theme.text)
            }
        }
        .themedRows()
    }
}

private struct PlanRow: View {
    @Environment(\.theme) private var theme
    let plan: Occurrence
    let activity: Activity?

    var body: some View {
        let ramp = theme.ramp(activity?.color ?? .graphite)
        HStack(spacing: Spacing.md) {
            Image(systemName: activity?.symbol ?? "circle.fill")
                .font(.system(size: 15))
                .foregroundStyle(Color(ramp.text))
                .frame(width: 34, height: 34)
                .background(Color(ramp.soft), in: .rect(cornerRadius: Radius.sm))
            VStack(alignment: .leading, spacing: Spacing.xs) {
                Text(plan.title ?? activity?.name ?? String(localized: "Untitled"))
                    .textVariant(.headline)
                    .foregroundStyle(theme.text)
                    .lineLimit(1)
                Text(formatRange(plan.startMinute, plan.startMinute + plan.durationMin))
                    .textVariant(.caption)
                    .foregroundStyle(theme.textSecondary)
                    .monospacedDigit()
            }
            Spacer(minLength: 0)
            if let assigneeId = plan.assigneeId {
                PersonAvatar(userId: assigneeId, size: 26)
            }
        }
    }
}
