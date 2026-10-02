#if DEBUG
import DayoData
import Foundation
import GRDB

/// `DAYO_DEMO_EMPTY=activities,habits,events` clears those from the sample world, so
/// their empty states can be seen.
enum DemoEmpty {
    static func clear(_ database: AppDatabase) throws {
        let kinds = (ProcessInfo.processInfo.environment["DAYO_DEMO_EMPTY"] ?? "").split(separator: ",")
        try database.writer.write { db in
            if kinds.contains("activities") { try db.execute(sql: "DELETE FROM activities") }
            if kinds.contains("events") { try db.execute(sql: "DELETE FROM scheduleRules") }
            if kinds.contains("habits") {
                try db.execute(sql: "DELETE FROM habitLogs")
                try db.execute(sql: "DELETE FROM habits")
            }
        }
    }
}
#endif
