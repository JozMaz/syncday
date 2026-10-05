import SyncdayCore
import SyncdayUI
import SwiftUI

/// Only for a group event: everyone, or the one person it is for.
struct AssigneeField: View {
    @Environment(Directory.self) private var directory
    let groupId: Id
    @Binding var assigneeId: Id?

    var body: some View {
        Section {
            ScrollView(.horizontal) {
                HStack(spacing: Spacing.sm) {
                    ChoiceChip(selected: assigneeId == nil, look: .outlined) { assigneeId = nil } label: {
                        Image(systemName: "person.3.fill").font(.system(size: 12, weight: .semibold))
                        Text("Everyone")
                    }
                    ForEach(directory.members(of: groupId)) { member in
                        ChoiceChip(selected: assigneeId == member.userId, look: .outlined) {
                            assigneeId = member.userId
                        } label: {
                            PersonAvatar(userId: member.userId, size: 18)
                            Text(directory.name(of: member.userId))
                        }
                    }
                }
                .padding(.horizontal, Spacing.gutter)
                .padding(.vertical, Spacing.md)
            }
            .scrollIndicators(.hidden)
            .listRowInsets(EdgeInsets())
        } header: {
            Text("For")
        } footer: {
            Text("Only the person it is for gets its reminders.")
        }
        .themedRows()
    }
}
