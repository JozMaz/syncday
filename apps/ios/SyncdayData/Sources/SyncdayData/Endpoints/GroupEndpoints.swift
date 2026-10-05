import SyncdayCore
import GRDB

/// Group administration. These run on the server rather than through sync because
/// membership and roles are rows only the server may write.
public struct GroupEndpoints: Sendable {
    private let api: APIClient
    private let database: AppDatabase

    public init(api: APIClient, database: AppDatabase) {
        self.api = api
        self.database = database
    }

    public func create(name: String) async throws -> ScheduleGroup {
        let created = try await api.send(.post, "/v1/groups", body: ["name": name], as: CreatedGroup.self)
        // Written locally at once: the screen that opens next reads the mirror.
        try await database.writer.write { db in
            try created.group.upsert(db)
            try created.member.upsert(db)
        }
        return created.group
    }

    /// The server answers with its bare row, without `ownerPlan`, so the change
    /// reaches the local mirror through the next pull instead.
    public func update(_ groupId: Id, _ patch: GroupPatch) async throws {
        try await api.send(.patch, "/v1/groups/\(groupId)", body: patch)
    }

    /// The group leaves the device as soon as the server confirms, rather than
    /// lingering until the next pull.
    public func delete(_ groupId: Id) async throws {
        try await api.send(.delete, "/v1/groups/\(groupId)")
        try await GroupRepository(database).forget(groupId)
    }

    public func leave(_ groupId: Id) async throws {
        try await api.send(.post, "/v1/groups/\(groupId)/leave")
        try await GroupRepository(database).forget(groupId)
    }

    public func setRole(groupId: Id, userId: Id, role: MemberRole) async throws -> GroupMember {
        try await api.send(.patch, "/v1/groups/\(groupId)/members/\(userId)", body: ["role": role])
    }

    public func removeMember(groupId: Id, userId: Id) async throws {
        try await api.send(.delete, "/v1/groups/\(groupId)/members/\(userId)")
    }

    public func invite(groupId: Id, email: String, role: MemberRole) async throws -> CreatedInvite {
        try await api.send(.post, "/v1/groups/\(groupId)/invites", body: InviteBody(email: email, role: role))
    }

    public func invites(groupId: Id) async throws -> [SentInvite] {
        try await api.send(.get, "/v1/groups/\(groupId)/invites", as: SentInviteList.self).invites
    }

    public func revokeInvite(groupId: Id, inviteId: Id) async throws {
        try await api.send(.delete, "/v1/groups/\(groupId)/invites/\(inviteId)")
    }
}

private struct CreatedGroup: Decodable {
    let group: ScheduleGroup
    let member: GroupMember
}

private struct InviteBody: Encodable {
    let email: String
    let role: MemberRole
}

private struct SentInviteList: Decodable {
    let invites: [SentInvite]
}
