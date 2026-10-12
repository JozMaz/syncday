import SyncdayCore

/// What the onboarding group step collects.
public struct GroupSetup: Hashable, Sendable {
    public var name: String
    public var policy: EventPolicy
    public var emails: [String]

    public init(name: String, policy: EventPolicy, emails: [String] = []) {
        self.name = name
        self.policy = policy
        self.emails = emails
    }
}

/// Creates a group ready to use: its policy and an invitation per address, each
/// handed back as soon as it exists since the link may be the only way it
/// reaches anyone.
public struct GroupSetupService: Sendable {
    private let groups: GroupEndpoints

    public init(groups: GroupEndpoints) {
        self.groups = groups
    }

    @discardableResult
    public func create(
        _ setup: GroupSetup, onInvite: @Sendable (CreatedInvite) async -> Void = { _ in }
    ) async throws -> ScheduleGroup {
        let group = try await groups.create(name: setup.name)
        if setup.policy != group.eventPolicy {
            try await groups.update(group.id, GroupPatch(eventPolicy: setup.policy))
        }
        for email in setup.emails {
            await onInvite(try await groups.invite(groupId: group.id, email: normaliseEmail(email), role: .member))
        }
        return group
    }
}
