import SyncdayCore
import GRDB

public struct ActivityDraft: Hashable, Sendable {
    public var name: String
    public var symbol: String
    public var color: ColorKey
    public var defaultDurationMin: DurationMinutes
    public var sortOrder: Int
    public var groupId: Id?

    public init(name: String, symbol: String, color: ColorKey, defaultDurationMin: DurationMinutes, sortOrder: Int = 0, groupId: Id? = nil) {
        self.name = name
        self.symbol = symbol
        self.color = color
        self.defaultDurationMin = defaultDurationMin
        self.sortOrder = sortOrder
        self.groupId = groupId
    }
}

public struct ActivityRepository: Sendable {
    private let database: AppDatabase

    public init(_ database: AppDatabase) {
        self.database = database
    }

    /// Live activities in the order the person arranged them.
    public static func active() -> QueryInterfaceRequest<Activity> {
        Activity.all().live().order(Column("sortOrder"), Column("name"))
    }

    @discardableResult
    public func create(_ draft: ActivityDraft) async throws -> Activity {
        try await database.writer.write { db in try Self.create(draft, db) }
    }

    static func create(_ draft: ActivityDraft, _ db: Database) throws -> Activity {
        let now = timestamp()
        return try db.savePending(
            Activity(
                id: newId(), name: draft.name, symbol: draft.symbol, color: draft.color,
                defaultDurationMin: draft.defaultDurationMin, sortOrder: draft.sortOrder, groupId: draft.groupId,
                createdAt: now, updatedAt: now
            ),
            now: now
        )
    }

    public func update(_ id: Id, _ change: @Sendable @escaping (inout Activity) -> Void) async throws {
        try await database.writer.write { db in _ = try db.edit(Activity.self, id, change) }
    }

    public func setArchived(_ id: Id, _ isArchived: Bool) async throws {
        try await update(id) { $0.isArchived = isArchived }
    }

    /// How many plans are built on the activity, i.e. what deleting it would take with it.
    public func usage(_ id: Id) async throws -> Int {
        try await database.reader.read { db in
            try ScheduleRule.all().live().filter(Column("activityId") == id).fetchCount(db)
        }
    }

    /// An activity never goes alone: every plan built on it goes with it, on every
    /// day it repeats, so nothing is left behind as an event without an activity.
    /// A single day moved onto it from another plan falls back to that plan's own.
    public func delete(_ id: Id) async throws {
        try await database.writer.write { db in
            let now = timestamp()
            let ruleIds = try ScheduleRule.all().live().filter(Column("activityId") == id).fetchAll(db).map(\.id)
            try db.tombstone(ScheduleRule.self, ids: ruleIds, now: now)
            if !ruleIds.isEmpty {
                let overrideIds = try OccurrenceOverride.all().live().filter(ruleIds.contains(Column("ruleId"))).fetchAll(db).map(\.id)
                try db.tombstone(OccurrenceOverride.self, ids: overrideIds, now: now)
            }
            let borrowed = try OccurrenceOverride.all().live().filter(Column("activityId") == id).fetchAll(db)
            for override in borrowed {
                try db.edit(OccurrenceOverride.self, override.id, now: now) { $0.activityId = nil }
            }
            try db.tombstone(Activity.self, ids: [id], now: now)
        }
    }

    public func reorder(_ orderedIds: [Id]) async throws {
        try await database.writer.write { db in
            let now = timestamp()
            for (index, id) in orderedIds.enumerated() {
                try db.edit(Activity.self, id, now: now) { $0.sortOrder = index }
            }
        }
    }

    /// Makes sure the activity behind a group event exists inside that group, so
    /// every member can resolve its name, icon and colour. Reuses a matching one
    /// rather than adding another copy.
    public func ensureInGroup(_ activityId: Id, groupId: Id?) async throws -> Id {
        guard let groupId else { return activityId }
        return try await database.writer.write { db in
            guard let activity = try Activity.fetchOne(db, key: activityId), activity.groupId != groupId else {
                return activityId
            }
            let inGroup = try Activity.all().live().filter(Column("groupId") == groupId).fetchAll(db)
            if let match = findEquivalentActivity(inGroup, activity) { return match.id }
            return try Self.create(
                ActivityDraft(
                    name: activity.name, symbol: activity.symbol, color: activity.color,
                    defaultDurationMin: activity.defaultDurationMin, sortOrder: activity.sortOrder, groupId: groupId
                ),
                db
            ).id
        }
    }
}
