import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// A group as a small card in its own colour: the name on a filled band with
/// its initial large behind it, then the people in it and what they have today.
struct GroupCard: View {
    @Environment(\.showGroupRoute) private var showGroupRoute
    @Environment(\.theme) private var theme
    let summary: GroupSummary
    let memberIds: [Id]
    @State private var plansToday = 0

    var body: some View {
        let ramp = theme.ramp(groupColour(summary.group))
        let date = today(in: .current)
        let groupId = summary.id
        Button { showGroupRoute(.group(summary.id)) } label: {
            VStack(spacing: 0) {
                band(ramp)
                footer(ramp)
            }
            .background(theme.surface)
            .clipShape(.rect(cornerRadius: Radius.lg))
        }
        .buttonStyle(.pressable(feedback: .selection))
        .accessibilityLabel(summary.group.name)
        .live($plansToday, id: GroupDayKey(groupId: groupId, date: date)) { db in
            try GroupDay.fetch(db, groupId: groupId, on: date).plans.count
        }
    }

    private func band(_ ramp: Ramp) -> some View {
        let onBase = Color(ramp.onBase)
        return HStack(spacing: Spacing.sm) {
            VStack(alignment: .leading, spacing: Spacing.xs) {
                HStack(spacing: Spacing.sm) {
                    Text(summary.group.name).textVariant(.title).foregroundStyle(onBase).lineLimit(1)
                    if summary.group.ownerPlan == .pro { ProBadge() }
                }
                Text(people).textVariant(.callout).foregroundStyle(onBase.opacity(0.85)).lineLimit(1)
            }
            Spacer(minLength: 0)
            Image(systemName: "chevron.right").font(.system(size: 14, weight: .semibold)).foregroundStyle(onBase.opacity(0.8))
        }
        .padding(Spacing.lg)
        .background(alignment: .topTrailing) {
            InitialWatermark(name: summary.group.name, size: 96, color: onBase.opacity(0.16)).padding(.trailing, Spacing.sm)
        }
        .background(Color(ramp.base))
        .clipped()
    }

    private func footer(_ ramp: Ramp) -> some View {
        let tint = plansToday > 0 ? Color(ramp.text) : theme.textTertiary
        return HStack(spacing: Spacing.sm) {
            FaceStack(userIds: memberIds, ring: theme.surface, restColor: theme.textSecondary)
            Spacer(minLength: 0)
            HStack(spacing: Spacing.xs) {
                Image(systemName: "calendar").font(.system(size: 13))
                Text(todayLabel).textVariant(.caption).contentTransition(.numericText())
            }
            .foregroundStyle(tint)
        }
        .padding(.horizontal, Spacing.lg)
        .padding(.vertical, Spacing.md)
    }

    private var people: String {
        let count = summary.memberCount == 1
            ? String(localized: "1 person") : String(localized: "\(summary.memberCount) people")
        return describeAccess(summary.access).canManage ? "\(count) · \(String(localized: "You own it"))" : count
    }

    private var todayLabel: String {
        switch plansToday {
        case 0: String(localized: "Nothing today")
        case 1: String(localized: "1 plan today")
        default: String(localized: "\(plansToday) plans today")
        }
    }
}

/// Restarts a group's day query when the group or the date changes.
struct GroupDayKey: Equatable {
    let groupId: Id
    let date: LocalDate
}
