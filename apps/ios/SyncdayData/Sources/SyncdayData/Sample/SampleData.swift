#if DEBUG
import SyncdayCore
import Foundation
import GRDB

/// Development builds only: fills the account with a believable fortnight to
/// try the app on, and takes it back out again. Groups are the server's, so the
/// caller makes them and passes their ids in.
public struct SampleData: Sendable {
    static let seededKey = "dev.sampleData"

    let database: AppDatabase
    let storage: any KeyValueStore

    public init(database: AppDatabase, storage: any KeyValueStore) {
        self.database = database
        self.storage = storage
    }

    public var isLoaded: Bool { storage.data(forKey: Self.seededKey) != nil }

    public func load(groups: [SampleGroup: Id], timeZone: TimeZone = .current) async throws {
        let seeded = try await database.writer.write { db in try SampleSeed(db, timeZone: timeZone).run(groups: groups) }
        remember(seeded)
    }

    /// Takes the sample data back out: everything in the sample groups, personal
    /// events that match the sample week exactly, and the habits and focus time
    /// the seed created. Finding them rather than trusting a saved list also
    /// clears copies left by an earlier run. Returns the sample groups, for the
    /// caller to delete on the server.
    public func unload() async throws -> [Id] {
        let seeded = remembered
        let groupIds = try await database.writer.write { db in try Self.remove(seeded, db) }
        storage.set(nil as Data?, forKey: Self.seededKey)
        return groupIds
    }

    func remember(_ seeded: SeededSample) {
        storage.set(try? JSONEncoder().encode(seeded), forKey: Self.seededKey)
    }

    private var remembered: SeededSample {
        storage.data(forKey: Self.seededKey).flatMap { try? JSONDecoder().decode(SeededSample.self, from: $0) } ?? SeededSample()
    }

    private static func remove(_ seeded: SeededSample, _ db: Database) throws -> [Id] {
        let groupIds = try GroupRepository.active().fetchAll(db).filter { sampleGroupNames.contains($0.name) }.map(\.id)
        let names = Dictionary(try Activity.fetchAll(db).map { ($0.id, $0.name) }, uniquingKeysWith: { first, _ in first })
        let ruleIds = try RuleRepository.active().fetchAll(db).filter { rule in
            rule.groupId.map(groupIds.contains) ?? isSampleRule(rule, activityName: names[rule.activityId])
        }.map(\.id)
        let overrideIds = try OccurrenceOverride.all().live().filter(ruleIds.contains(Column("ruleId"))).fetchAll(db).map(\.id)
        try db.tombstone(ScheduleRule.self, ids: ruleIds)
        try db.tombstone(OccurrenceOverride.self, ids: overrideIds)
        try db.tombstone(Habit.self, ids: seeded.habits)
        try db.tombstone(FocusSession.self, ids: seeded.focusSessions)
        return groupIds
    }
}
#endif
