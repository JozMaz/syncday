import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// One group: who is in it, what it has on today, and everything its owner can change.
struct GroupScreen: View {
    @Environment(AppEnvironment.self) private var environment
    let groupId: Id

    var body: some View {
        GroupDetail(model: GroupDetailModel(groupId: groupId, environment: environment))
    }
}

private struct GroupDetail: View {
    @Environment(Directory.self) private var directory
    @Environment(\.theme) private var theme
    @State private var model: GroupDetailModel
    @State private var day = GroupDay()
    @State private var notes: [GroupNote] = []

    init(model: GroupDetailModel) {
        _model = State(initialValue: model)
    }

    var body: some View {
        let groupId = model.groupId
        let date = today(in: .current)
        let shown = GroupNotesSection.shown
        Group {
            if let summary = directory.group(groupId) {
                content(summary)
            } else {
                ContentUnavailableView("This group no longer exists.", systemImage: "person.3")
                    .navigationTitle("Groups")
            }
        }
        .themedForm()
        .live($day, id: GroupDayKey(groupId: groupId, date: date)) { db in
            try GroupDay.fetch(db, groupId: groupId, on: date)
        }
        .live($notes, id: groupId) { db in try ClubRepository.notes(db, in: groupId, limit: shown) }
    }

    private func content(_ summary: GroupSummary) -> some View {
        let group = summary.group
        let isOwner = summary.access.role == .owner
        let members = directory.members(of: group.id).sorted { $0.role == .owner && $1.role != .owner }

        return Form {
            EdgeSection {
                VStack(spacing: Spacing.md) {
                    GroupHero(group: group, memberIds: members.map(\.userId))
                    GroupActions(group: group, canInvite: isOwner, canPlan: canWriteEvents(summary.access)) { email in
                        Task { await model.invite(email) }
                    }
                }
            }

            GroupToday(day: day)
            MembersSection(members: members, canManage: isOwner, model: model).id("middle")
            if isOwner { InviteField(memberCount: members.count, model: model) }
            GroupNotesSection(summary: summary, notes: notes)
            NameField(name: group.name, editable: isOwner) { name in Task { await model.rename(name) } }.id("end")
            PolicyField(policy: group.eventPolicy, editable: isOwner, model: model)
            TeamSection(group: group, isOwner: isOwner, model: model)

            if let error = model.error {
                Section { Text(error).textVariant(.caption).foregroundStyle(theme.danger) }.themedRows()
            }

            ExitGroupSection(group: group, isOwner: isOwner, model: model)
        }
        .demoScroll()
        .navigationTitle("")
        .navigationBarTitleDisplayMode(.inline)
        .animation(.default, value: model.invites)
        .animation(.default, value: model.error)
        // Again whenever someone joins, so an invitation just accepted, here or
        // on another phone, stops showing as invited the moment its person arrives.
        .task(id: InviteReload(isOwner: isOwner, memberIds: members.map(\.userId).sorted())) {
            await model.loadInvites(isOwner: isOwner)
        }
    }
}

/// What the list of invitations depends on: who may see it, and who is in.
private struct InviteReload: Hashable {
    let isOwner: Bool
    let memberIds: [Id]
}
