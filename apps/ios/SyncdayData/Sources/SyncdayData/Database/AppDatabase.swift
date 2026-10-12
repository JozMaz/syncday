import SyncdayCore
import Foundation
import GRDB

/// The device's local-first store. Every screen reads from here; the network only
/// ever feeds it through sync.
public final class AppDatabase: Sendable {
    public let writer: any DatabaseWriter

    public init(_ writer: any DatabaseWriter) throws {
        self.writer = writer
        try Schema.migrator().migrate(writer)
    }

    /// Shared with the widget extension through the App Group container.
    public static func onDisk(at url: URL) throws -> AppDatabase {
        try DatabaseFolder.prepare(url.deletingLastPathComponent())
        var config = Configuration()
        config.prepareDatabase { db in
            try db.execute(sql: "PRAGMA journal_mode = WAL")
        }
        let database = try AppDatabase(DatabasePool(path: url.path, configuration: config))
        DatabaseFolder.protectContents(of: url.deletingLastPathComponent())
        return database
    }

    public static func inMemory() throws -> AppDatabase {
        try AppDatabase(DatabaseQueue())
    }

    public var reader: any DatabaseReader { writer }
}
