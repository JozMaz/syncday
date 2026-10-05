import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// The ruler and one timeline per member, in a single card.
struct AvailabilityBoard: View {
    let groupId: Id
    let members: [MemberAvailability]
    let loading: Bool

    var body: some View {
        VStack(spacing: 10) {
            HourRuler().padding(.leading, MemberTimeline.nameWidth)
            if loading && members.isEmpty { ProgressView().frame(maxWidth: .infinity) }
            ForEach(members, id: \.userId) { member in
                MemberTimeline(member: member, groupId: groupId)
            }
        }
        .padding(.vertical, Spacing.xs)
        .opacity(loading && !members.isEmpty ? 0.5 : 1)
    }
}
