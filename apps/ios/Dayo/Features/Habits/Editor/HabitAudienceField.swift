import DayoCore
import DayoUI
import SwiftUI

/// Who a goal is for: just me, everyone in a group (each on their own), or one
/// person in it. Only groups the viewer may add to are offered.
struct HabitAudienceField: View {
    @Environment(Directory.self) private var directory
    @Binding var audience: HabitAudience

    var body: some View {
        let groups = directory.writable
        if !groups.isEmpty {
            Section {
                VStack(alignment: .leading, spacing: Spacing.md) {
                    row {
                        AudienceChip(selected: chosen(nil, nil), action: { choose(nil, nil) }) {
                            Image(systemName: "person.fill").font(.system(size: 12))
                            Text("Just me")
                        }
                        ForEach(groups) { summary in
                            AudienceChip(selected: chosen(summary.id, nil), action: { choose(summary.id, nil) }) {
                                GroupDot(groupId: summary.id)
                                Text("Everyone in \(summary.group.name)")
                            }
                        }
                    }
                    if let groupId = audience.groupId {
                        row {
                            ForEach(directory.members(of: groupId)) { member in
                                AudienceChip(selected: chosen(groupId, member.userId), action: { choose(groupId, member.userId) }) {
                                    PersonAvatar(userId: member.userId, size: 18)
                                    Text(directory.name(of: member.userId))
                                }
                            }
                        }
                        .transition(.opacity.combined(with: .move(edge: .top)))
                    }
                }
                .padding(.vertical, Spacing.sm)
                .animation(.snappy, value: audience)
                .listRowInsets(EdgeInsets())
            } header: {
                Text("For whom")
            } footer: {
                Text("A shared goal reminds each person on their own phone. Everyone tracks their own amount.")
            }
        }
    }

    private func row(@ViewBuilder _ content: () -> some View) -> some View {
        ScrollView(.horizontal) {
            HStack(spacing: Spacing.sm) { content() }
        }
        .scrollIndicators(.hidden)
        .contentMargins(.horizontal, Spacing.gutter, for: .scrollContent)
    }

    private func chosen(_ groupId: Id?, _ assigneeId: Id?) -> Bool {
        audience.groupId == groupId && audience.assigneeId == assigneeId
    }

    private func choose(_ groupId: Id?, _ assigneeId: Id?) {
        audience = HabitAudience(groupId: groupId, assigneeId: assigneeId)
    }
}
