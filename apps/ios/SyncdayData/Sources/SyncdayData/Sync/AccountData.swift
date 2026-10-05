import SyncdayCore
import Foundation
import GRDB

/// Who the local rows belong to, and the starter data a new account gets.
public enum AccountData {
    static var allTables: [String] {
        SyncTables.synced.map { $0.databaseTableName } + SyncTables.mirrored.map { $0.databaseTableName } + ["localState"]
    }

    /// Called on every sign-in. Another account's rows, or rows nobody claimed,
    /// must never leak into this account or get pushed under its name.
    public static func adopt(_ db: Database, userId: Id) throws {
        let owner = try LocalState.read(db, .dataOwner)
        if owner != userId {
            try wipe(db)
        }
        try LocalState.write(db, .syncCursor, nil)
        try LocalState.write(db, .dataOwner, userId)
    }

    public static func owner(_ db: Database) throws -> Id? {
        try LocalState.read(db, .dataOwner)
    }

    public static func wipe(_ db: Database) throws {
        for table in allTables {
            try db.execute(sql: "DELETE FROM \(table)")
        }
    }

    /// Runs once the first full pull for an account is in: a returning person gets
    /// their own data back; only someone with nothing yet gets the presets.
    static func seedIfEmpty(_ db: Database, userId: Id) throws {
        let now = timestamp()
        if try SettingsRecord.fetchOne(db, key: userId) == nil {
            try SettingsRecord(
                id: userId, settings: UserSettings(timeZone: TimeZone.current.identifier), createdAt: now, updatedAt: now
            ).insert(db)
        }
        let hasActivities = try Activity.filter(Column("groupId") == nil).fetchCount(db) > 0
        guard !hasActivities else { return }
        for (index, preset) in activityPresets.enumerated() {
            try Activity(
                id: newId(), name: preset.name, symbol: preset.symbol, color: preset.color,
                defaultDurationMin: preset.defaultDurationMin, sortOrder: index, createdAt: now, updatedAt: now
            ).insert(db)
        }
    }

    /// Personal plans whose activity is gone have nothing left to show.
    static func dropOrphanedPlans(_ db: Database) throws {
        let now = timestamp()
        try db.execute(
            sql: """
            UPDATE scheduleRules SET deletedAt = ?, updatedAt = ?, syncStatus = 'pending'
            WHERE deletedAt IS NULL AND groupId IS NULL
              AND activityId IN (SELECT id FROM activities WHERE deletedAt IS NOT NULL)
            """,
            arguments: [now, now]
        )
    }

    /// Group rows stay only while you are in the group. `groupIds` is the
    /// server's full membership list, not a delta.
    static func purgeLeftGroups(_ db: Database, keeping groupIds: [Id]) throws {
        let kept = groupIds.isEmpty ? "" : "AND groupId NOT IN (\(groupIds.map { _ in "?" }.joined(separator: ",")))"
        let arguments = StatementArguments(groupIds)
        for table in SyncTables.groupScoped {
            try db.execute(sql: "DELETE FROM \(table) WHERE groupId IS NOT NULL \(kept)", arguments: arguments)
        }
        try db.execute(sql: "DELETE FROM groupMembers WHERE 1 \(kept)", arguments: arguments)
        let keptGroups = groupIds.isEmpty ? "" : "WHERE id NOT IN (\(groupIds.map { _ in "?" }.joined(separator: ",")))"
        try db.execute(sql: "DELETE FROM groups \(keptGroups)", arguments: arguments)
    }
}
