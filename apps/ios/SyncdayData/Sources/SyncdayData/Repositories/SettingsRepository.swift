import SyncdayCore
import Foundation
import GRDB

/// The signed-in account's preferences. The row is keyed by the account id, and
/// the time zone is always the device's, never stored.
public struct SettingsRepository: Sendable {
    private let database: AppDatabase

    public init(_ database: AppDatabase) {
        self.database = database
    }

    /// What a screen shows before the account's row has arrived.
    public static var fallback: UserSettings {
        UserSettings(timeZone: TimeZone.current.identifier)
    }

    /// For `ValueObservation.tracking(SettingsRepository.fetch)`: follows both the
    /// row and a change of account.
    public static func fetch(_ db: Database) throws -> UserSettings {
        guard let owner = try AccountData.owner(db), let record = try SettingsRecord.fetchOne(db, key: owner) else {
            return fallback
        }
        return record.settings(timeZone: TimeZone.current.identifier)
    }

    public func current() async throws -> UserSettings {
        try await database.reader.read(Self.fetch)
    }

    /// Creates the row from the defaults when it is missing. A no-op while no
    /// account owns the local data.
    public func update(_ change: @Sendable @escaping (inout UserSettings) -> Void) async throws {
        try await database.writer.write { db in
            guard let owner = try AccountData.owner(db) else { return }
            let now = timestamp()
            let existing = try SettingsRecord.fetchOne(db, key: owner)
            var settings = existing?.settings(timeZone: TimeZone.current.identifier) ?? Self.fallback
            change(&settings)
            try db.savePending(
                SettingsRecord(id: owner, settings: settings, createdAt: existing?.createdAt ?? now, updatedAt: now),
                now: now
            )
        }
    }
}
