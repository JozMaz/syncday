import SyncdayCore
import GRDB

/// `authorId` is left to the server, which stamps it from the authenticated
/// account — a client that could set it would be able to sign someone else's
/// name to an event.
public struct RuleDraft: Hashable, Sendable {
    public var activityId: Id
    public var title: String?
    public var notes: String?
    public var startMinute: Minutes
    public var durationMin: DurationMinutes
    public var freq: Frequency
    public var detailScope: DetailScope
    public var interval: Int
    public var byWeekday: WeekdayMask?
    public var byMonthDay: Int?
    public var startDate: LocalDate
    public var untilDate: LocalDate?
    public var priority: Priority
    public var assigneeId: Id?
    public var groupId: Id?

    public init(
        activityId: Id, title: String? = nil, notes: String? = nil, startMinute: Minutes, durationMin: DurationMinutes,
        freq: Frequency = .none, detailScope: DetailScope = .series, interval: Int = 1, byWeekday: WeekdayMask? = nil,
        byMonthDay: Int? = nil, startDate: LocalDate, untilDate: LocalDate? = nil, priority: Priority = .none,
        assigneeId: Id? = nil, groupId: Id? = nil
    ) {
        self.activityId = activityId
        self.title = title
        self.notes = notes
        self.startMinute = startMinute
        self.durationMin = durationMin
        self.freq = freq
        self.detailScope = detailScope
        self.interval = interval
        self.byWeekday = byWeekday
        self.byMonthDay = byMonthDay
        self.startDate = startDate
        self.untilDate = untilDate
        self.priority = priority
        self.assigneeId = assigneeId
        self.groupId = groupId
    }
}

public struct RuleRepository: Sendable {
    private let database: AppDatabase

    public init(_ database: AppDatabase) {
        self.database = database
    }

    public static func active() -> QueryInterfaceRequest<ScheduleRule> {
        ScheduleRule.all().live()
    }

    @discardableResult
    public func create(_ draft: RuleDraft) async throws -> ScheduleRule {
        try await database.writer.write { db in try Self.create(draft, db) }
    }

    static func create(_ draft: RuleDraft, _ db: Database) throws -> ScheduleRule {
        let now = timestamp()
        return try db.savePending(
            ScheduleRule(
                id: newId(), activityId: draft.activityId, title: draft.title, notes: draft.notes,
                startMinute: draft.startMinute, durationMin: draft.durationMin, freq: draft.freq,
                detailScope: draft.detailScope, interval: draft.interval, byWeekday: draft.byWeekday,
                byMonthDay: draft.byMonthDay, startDate: draft.startDate, untilDate: draft.untilDate,
                priority: draft.priority, groupId: draft.groupId, assigneeId: draft.assigneeId,
                createdAt: now, updatedAt: now
            ),
            now: now
        )
    }

    public func update(_ id: Id, _ change: @Sendable @escaping (inout ScheduleRule) -> Void) async throws {
        try await database.writer.write { db in _ = try db.edit(ScheduleRule.self, id, change) }
    }

    public func delete(_ id: Id) async throws {
        try await database.writer.write { db in
            let now = timestamp()
            try db.tombstone(ScheduleRule.self, ids: [id], now: now)
            let overrideIds = try OccurrenceOverride.all().live().filter(Column("ruleId") == id).fetchAll(db).map(\.id)
            try db.tombstone(OccurrenceOverride.self, ids: overrideIds, now: now)
        }
    }

    /// Copies an event onto one day as a one-off. Duplicating the recurrence instead
    /// would put an identical series on top of the original, which reads as a bug.
    /// `groupId` is passed in rather than inherited so a copy of somebody else's
    /// group event can land in the caller's own schedule.
    @discardableResult
    public func duplicate(_ ruleId: Id, on date: LocalDate, groupId: Id? = nil) async throws -> ScheduleRule? {
        try await database.writer.write { db in
            guard let rule = try ScheduleRule.fetchOne(db, key: ruleId) else { return nil }
            return try Self.create(
                RuleDraft(
                    activityId: rule.activityId, title: rule.title, notes: rule.notes, startMinute: rule.startMinute,
                    durationMin: rule.durationMin, startDate: date, priority: rule.priority, groupId: groupId
                ),
                db
            )
        }
    }

    public func get(_ id: Id) async throws -> ScheduleRule? {
        try await database.reader.read { db in try ScheduleRule.fetchOne(db, key: id) }
    }
}
