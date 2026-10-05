import SyncdayCore
import GRDB

/// What the onboarding group step collects.
public struct GroupSetup: Hashable, Sendable {
    public var name: String
    public var policy: EventPolicy
    public var emails: [String]
    /// The club template: practice every Tuesday and Thursday at six.
    public var practice: Bool

    public init(name: String, policy: EventPolicy, emails: [String] = [], practice: Bool = false) {
        self.name = name
        self.policy = policy
        self.emails = emails
        self.practice = practice
    }
}

/// Creates a group ready to use: its policy, a first recurring event if asked
/// for, and an invitation per address, each handed back as soon as it exists
/// since the link may be the only way it reaches anyone.
public struct GroupSetupService: Sendable {
    static let practiceStart: Minutes = 18 * 60
    static let practiceLength: DurationMinutes = 90

    private let groups: GroupEndpoints
    private let database: AppDatabase

    public init(groups: GroupEndpoints, database: AppDatabase) {
        self.groups = groups
        self.database = database
    }

    @discardableResult
    public func create(
        _ setup: GroupSetup, startDate: LocalDate, onInvite: @Sendable (CreatedInvite) async -> Void = { _ in }
    ) async throws -> ScheduleGroup {
        let group = try await groups.create(name: setup.name)
        if setup.policy != group.eventPolicy {
            try await groups.update(group.id, GroupPatch(eventPolicy: setup.policy))
        }
        if setup.practice { try await addWeeklyPractice(groupId: group.id, startDate: startDate) }
        for email in setup.emails {
            await onInvite(try await groups.invite(groupId: group.id, email: normaliseEmail(email), role: .member))
        }
        return group
    }

    private func addWeeklyPractice(groupId: Id, startDate: LocalDate) async throws {
        try await database.writer.write { db in
            let activity = try ActivityRepository.create(
                ActivityDraft(
                    name: "Practice", symbol: "figure.run", color: .teal, defaultDurationMin: Self.practiceLength,
                    groupId: groupId
                ),
                db
            )
            _ = try RuleRepository.create(
                RuleDraft(
                    activityId: activity.id, startMinute: Self.practiceStart, durationMin: Self.practiceLength,
                    freq: .weekly, byWeekday: WeekdayMask(.tuesday, .thursday), startDate: startDate, groupId: groupId
                ),
                db
            )
        }
    }
}
