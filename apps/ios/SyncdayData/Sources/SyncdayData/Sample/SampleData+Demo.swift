#if DEBUG
import SyncdayCore
import Foundation
import GRDB

extension SampleData {
    /// Demo mode: the viewer's local data, the sample fortnight and three groups
    /// full of other people, all written before the first screen draws. Nothing
    /// here may reach a server, so it only belongs on a throwaway database.
    public func loadDemo(viewer: Account, themeMode: ThemeMode? = nil, timeZone: TimeZone = .current) throws {
        let seeded = try database.writer.write { db in
            try AccountData.adopt(db, userId: viewer.id)
            try AccountData.seedIfEmpty(db, userId: viewer.id)
            if let themeMode { try Self.setThemeMode(themeMode, owner: viewer.id, db) }
            let crew = try DemoCrew.mirror(db, viewer: viewer)
            let seed = SampleSeed(db, timeZone: timeZone)
            let seeded = try seed.run(groups: crew.groups)
            try crew.populate(seed)
            return seeded
        }
        remember(seeded)
    }

    private static func setThemeMode(_ mode: ThemeMode, owner: Id, _ db: Database) throws {
        guard var record = try SettingsRecord.fetchOne(db, key: owner) else { return }
        var settings = record.settings(timeZone: TimeZone.current.identifier)
        settings.themeMode = mode
        record = SettingsRecord(id: owner, settings: settings, createdAt: record.createdAt, updatedAt: timestamp())
        try record.update(db)
    }
}
#endif
