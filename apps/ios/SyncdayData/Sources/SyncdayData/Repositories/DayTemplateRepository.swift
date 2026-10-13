import SyncdayCore
import GRDB

/// What laying a template onto a day did: plans added, and plans left out
/// because their activity or group is no longer there to put them in.
public struct TemplateApplied: Hashable, Sendable {
    public var added: Int
    public var skipped: Int
}

public struct DayTemplateRepository: Sendable {
    private let database: AppDatabase

    public init(_ database: AppDatabase) {
        self.database = database
    }

    public static func active() -> QueryInterfaceRequest<DayTemplate> {
        DayTemplate.all().live().order(Column("createdAt"))
    }

    /// Saves the chosen plans of `date` as a template; nil when there were none.
    @discardableResult
    public func save(name: String, from date: LocalDate, including ruleIds: Set<Id>) async throws -> DayTemplate? {
        try await database.writer.write { db in
            let rules = try RuleRepository.active().fetchAll(db)
            let overrides = try OverrideRepository.active().fetchAll(db)
            let items = dayTemplateItems(expandDay(rules, overrides, on: date), on: date, including: ruleIds)
            guard !items.isEmpty else { return nil }
            let now = timestamp()
            return try db.savePending(
                DayTemplate(id: newId(), name: name, items: items, createdAt: now, updatedAt: now), now: now
            )
        }
    }

    public func rename(_ id: Id, to name: String) async throws {
        try await database.writer.write { db in _ = try db.edit(DayTemplate.self, id) { $0.name = name } }
    }

    public func delete(_ id: Id) async throws {
        try await database.writer.write { db in try db.tombstone(DayTemplate.self, ids: [id]) }
    }

    /// Adds the template's plans to `date` as one-off events. A plan shared with
    /// a group the viewer can no longer add to becomes their own, unless its
    /// activity belongs to that group, in which case it is left out.
    public func apply(_ template: DayTemplate, to date: LocalDate, writableGroups: Set<Id>) async throws -> TemplateApplied {
        try await database.writer.write { db in
            let activities = Dictionary(
                try ActivityRepository.active().fetchAll(db).map { ($0.id, $0) }, uniquingKeysWith: { first, _ in first }
            )
            var applied = TemplateApplied(added: 0, skipped: 0)
            for item in template.items {
                guard let activity = activities[item.activityId] else {
                    applied.skipped += 1
                    continue
                }
                let groupId = item.groupId.flatMap { writableGroups.contains($0) ? $0 : nil }
                if let activityGroup = activity.groupId, activityGroup != groupId {
                    applied.skipped += 1
                    continue
                }
                _ = try RuleRepository.create(
                    RuleDraft(
                        activityId: item.activityId, title: item.title, startMinute: item.startMinute,
                        durationMin: item.durationMin, startDate: date, priority: item.priority, groupId: groupId
                    ),
                    db
                )
                applied.added += 1
            }
            return applied
        }
    }
}
