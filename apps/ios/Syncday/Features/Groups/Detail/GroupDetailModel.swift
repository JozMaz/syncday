import SyncdayCore
import SyncdayData
import Observation

/// Everything the group screen changes. Membership and settings are the
/// server's, so each change goes there and the mirror is refreshed straight after.
@Observable
final class GroupDetailModel {
    let groupId: Id
    private(set) var invites: [SentInvite] = []
    private(set) var busy = false
    var error: String?

    private let endpoints: GroupEndpoints
    private let team: TeamEndpoints
    private let sync: SyncCoordinator
    private let router: Router

    init(groupId: Id, environment: AppEnvironment) {
        self.groupId = groupId
        endpoints = environment.groupEndpoints
        team = TeamEndpoints(api: environment.api)
        sync = environment.sync
        router = environment.router
    }

    /// Only the owner may list who has been invited.
    func loadInvites(isOwner: Bool) async {
        guard isOwner else { return invites = [] }
        invites = (try? await endpoints.invites(groupId: groupId)) ?? []
    }

    func rename(_ name: String) async {
        await run { try await self.endpoints.update(self.groupId, GroupPatch(name: name)) }
    }

    func setPolicy(_ policy: EventPolicy) async {
        await run { try await self.endpoints.update(self.groupId, GroupPatch(eventPolicy: policy)) }
    }

    func setWorkHours(from: FieldUpdate<Minutes>, to: FieldUpdate<Minutes>) async {
        await run { try await self.endpoints.update(self.groupId, GroupPatch(workFrom: from, workTo: to)) }
    }

    func setShareBusy(_ shareBusy: Bool) async {
        await run { try await self.team.setShareBusy(groupId: self.groupId, shareBusy) }
    }

    func setRole(_ userId: Id, _ role: MemberRole) async {
        await run { _ = try await self.endpoints.setRole(groupId: self.groupId, userId: userId, role: role) }
    }

    func remove(_ userId: Id) async {
        await run { try await self.endpoints.removeMember(groupId: self.groupId, userId: userId) }
    }

    /// Creates the invitation and hands its link to the share sheet.
    func invite(_ email: String) async {
        let created = await run {
            let created = try await self.endpoints.invite(groupId: self.groupId, email: email, role: .member)
            await self.loadInvites(isOwner: true)
            return created
        }
        if let created { await ShareSheet.present(created) }
    }

    func cancelInvite(_ inviteId: Id) async {
        await run {
            try await self.endpoints.revokeInvite(groupId: self.groupId, inviteId: inviteId)
            await self.loadInvites(isOwner: true)
        }
    }

    /// Deleting or leaving ends with the group gone from this device at once;
    /// the sync round that confirms it runs behind. Returns what to tell the
    /// person, or nil when it worked.
    func exit(deleting: Bool) async -> String? {
        busy = true
        error = nil
        defer { busy = false }
        do {
            if deleting { try await endpoints.delete(groupId) } else { try await endpoints.leave(groupId) }
            Task { await sync.syncNow() }
            return nil
        } catch {
            return error.userMessage
        }
    }

    /// A limit opens the paywall; anything else is shown on the screen.
    @discardableResult
    private func run<T>(_ action: @escaping () async throws -> T) async -> T? {
        busy = true
        error = nil
        defer { busy = false }
        do {
            let result = try await action()
            await sync.syncNow()
            return result
        } catch {
            if error.isLimit { router.present(.paywall(.largeGroups)) } else { self.error = error.userMessage }
            return nil
        }
    }
}
