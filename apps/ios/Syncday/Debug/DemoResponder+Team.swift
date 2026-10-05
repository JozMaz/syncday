#if DEBUG
import SyncdayCore
import SyncdayData
import Foundation
import GRDB

nonisolated extension DemoResponder {
    func availability(_ groupId: Id, on date: LocalDate) throws -> DemoReply {
        let group = try GroupState.read(groupId, database)
        guard let owner = group.group else { return try refusal(404, "Group not found", code: "not_found") }
        guard owner.ownerPlan == Plan.pro else { return try refusal(402, "Team views need Pro", code: "pro_required") }

        let day: DaySnapshot = try database.reader.read { db in try DaySnapshot.fetch(db, on: date) }
        let shared = day.segments.filter { $0.groupId == groupId }
        let mine = day.segments
            .filter { $0.groupId == nil && $0.endMinute - $0.startMinute < 240 }
            .map { BusyBlock(startMinute: $0.startMinute, endMinute: $0.endMinute) }
        let members = group.members.map { member -> MemberBody in
            let own = member.userId == viewer.id ? mine : privateTime(member.userId, on: date)
            let busy = (busyFor(member.userId, shared, []) + own).sorted { $0.startMinute < $1.startMinute }
            return MemberBody(userId: member.userId, shareBusy: member.shareBusy, busy: busy)
        }
        return try ok(AvailabilityBody(date: date, members: members))
    }

    func progress(_ groupId: Id, from: LocalDate, to: LocalDate) throws -> DemoReply {
        let group = try GroupState.read(groupId, database)
        guard let owner = group.group else { return try refusal(404, "Group not found", code: "not_found") }
        guard group.members.first(where: { $0.userId == viewer.id })?.role != GroupRole.member else {
            return try refusal(403, "Only those who run the group see its progress", code: "forbidden")
        }
        guard owner.ownerPlan == Plan.pro else { return try refusal(402, "Team views need Pro", code: "pro_required") }

        let until = min(to, today(in: .current))
        let occurrences = from <= until ? expandRules(group.rules, group.overrides, in: DateRange(from: from, to: until)) : []
        let marks = group.marks.filter { $0.occurrenceDate >= from && $0.occurrenceDate <= until }
        let members = group.members.map { member -> CountsBody in
            let planned = occurrences.filter { ($0.assigneeId ?? member.userId) == member.userId }
            if member.userId == viewer.id {
                let done = marks.filter { $0.outcome == .done }.count
                let missed = marks.filter { $0.outcome == .skipped }.count
                return CountsBody(userId: member.userId, planned: planned.count, done: done, missed: missed)
            }
            let keys = planned.map { "\($0.key)\(member.userId)" }
            let done = keys.filter { chance($0, 0.8) }.count
            let missed = keys.filter { !chance($0, 0.8) && chance("\($0)skip", 0.5) }.count
            return CountsBody(userId: member.userId, planned: planned.count, done: done, missed: missed)
        }
        return try ok(ProgressBody(from: from, to: to, days: from.days(to: to) + 1, members: members))
    }

    func invites(_ groupId: Id) throws -> DemoReply {
        let group = try GroupState.read(groupId, database)
        guard group.group?.ownerId == viewer.id else { return try ok(["invites": [InviteBody]()]) }
        let invite = InviteBody(
            id: newId(), email: "grandma@example.com", role: .member, status: .pending,
            expiresAt: timestamp(.now.addingTimeInterval(7 * 86_400)), createdAt: timestamp()
        )
        return try ok(["invites": [invite]])
    }

    /// Someone else's own plans, which the group only ever sees as busy.
    private func privateTime(_ userId: Id, on date: LocalDate) -> [BusyBlock] {
        let slots: [(Minutes, Minutes)] = [(600, 660), (840, 930), (960, 1020)]
        return slots
            .filter { chance("\($0.0)\(date)\(userId)", 0.4) }
            .map { BusyBlock(startMinute: $0.0, endMinute: $0.1) }
    }
}

/// One group as the server would look it up: who is in it and its plans.
private nonisolated struct GroupState: Sendable {
    var group: ScheduleGroup?
    var members: [GroupMember] = []
    var rules: [ScheduleRule] = []
    var overrides: [OccurrenceOverride] = []
    var marks: [OccurrenceMark] = []

    static func read(_ groupId: Id, _ database: AppDatabase) throws -> GroupState {
        try database.reader.read { db in
            var state = GroupState(group: try ScheduleGroup.fetchOne(db, key: groupId))
            state.members = try GroupRepository.members().filter(Column("groupId") == groupId).fetchAll(db)
            state.rules = try RuleRepository.active().filter(Column("groupId") == groupId).fetchAll(db)
            let ruleIds = state.rules.map(\.id)
            state.overrides = try OverrideRepository.active().filter(ruleIds.contains(Column("ruleId"))).fetchAll(db)
            state.marks = try MarkRepository.active().filter(ruleIds.contains(Column("ruleId"))).fetchAll(db)
            return state
        }
    }
}

private nonisolated struct AvailabilityBody: Encodable {
    let date: LocalDate
    let members: [MemberBody]
}

private nonisolated struct MemberBody: Encodable {
    let userId: Id
    let shareBusy: Bool
    let busy: [BusyBlock]
}

private nonisolated struct ProgressBody: Encodable {
    let from: LocalDate
    let to: LocalDate
    let days: Int
    let members: [CountsBody]
}

private nonisolated struct CountsBody: Encodable {
    let userId: Id
    let planned: Int
    let done: Int
    let missed: Int
}

private nonisolated struct InviteBody: Encodable {
    let id: Id
    let email: String
    let role: GroupRole
    let status: InviteStatus
    let expiresAt: Timestamp
    let createdAt: Timestamp
}
#endif
