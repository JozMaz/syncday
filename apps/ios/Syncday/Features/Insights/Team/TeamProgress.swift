import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// For owners and editors of Pro groups: who got through what the group planned.
struct TeamProgress: View {
    @Environment(\.theme) private var theme
    let groups: [GroupSummary]
    let progress: [Id: [MemberProgressCounts]]

    var body: some View {
        ForEach(groups) { summary in
            if let members = progress[summary.id], !members.isEmpty {
                Section {
                    ForEach(members, id: \.userId) { member in
                        MemberProgressRow(member: member)
                    }
                } header: {
                    Text("Team progress · \(summary.group.name)")
                } footer: {
                    Text("Events of this group done by each person this period.")
                }
                .listRowBackground(theme.surface)
            }
        }
    }
}
