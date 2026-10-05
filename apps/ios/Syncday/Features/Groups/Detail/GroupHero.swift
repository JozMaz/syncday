import SyncdayCore
import SyncdayUI
import SwiftUI

/// The group in its own colour, large: its name, who runs it and everyone's face.
struct GroupHero: View {
    @Environment(Directory.self) private var directory
    @Environment(\.theme) private var theme
    let group: ScheduleGroup
    let memberIds: [Id]

    var body: some View {
        let ramp = theme.ramp(groupColour(group))
        let onBase = Color(ramp.onBase)
        VStack(alignment: .leading, spacing: Spacing.lg) {
            VStack(alignment: .leading, spacing: Spacing.xs) {
                HStack(spacing: Spacing.sm) {
                    Text("Group").textCase(.uppercase).textVariant(.caption).foregroundStyle(onBase.opacity(0.8))
                    if group.ownerPlan == .pro { ProBadge() }
                }
                Text(group.name).textVariant(.display).foregroundStyle(onBase).lineLimit(2)
                Text(subtitle).textVariant(.callout).foregroundStyle(onBase.opacity(0.85))
            }
            FaceStack(
                userIds: memberIds, size: 34, overlap: 10, shown: 6, ring: Color(ramp.base), ringWidth: 2.5,
                restFont: .callout, restColor: onBase
            )
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(Spacing.xl)
        .background(alignment: .topTrailing) {
            InitialWatermark(name: group.name, size: 170, color: onBase.opacity(0.14)).offset(x: 6)
        }
        .background(Color(ramp.base))
        .clipShape(.rect(cornerRadius: Radius.xl))
    }

    private var subtitle: String {
        let people = memberIds.count == 1 ? String(localized: "1 person") : String(localized: "\(memberIds.count) people")
        return "\(people) · \(String(localized: "run by \(directory.name(of: group.ownerId))"))"
    }
}
