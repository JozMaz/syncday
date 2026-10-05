import SyncdayCore
import GRDB
@testable import SyncdayData

func syncStatusOf(_ database: AppDatabase, _ table: String, _ id: Id) throws -> String? {
    try database.reader.read { try String.fetchOne($0, sql: "SELECT syncStatus FROM \(table) WHERE id = ?", arguments: [id]) }
}

func markAllSynced(_ database: AppDatabase, _ table: String) throws {
    try database.writer.write { try $0.execute(sql: "UPDATE \(table) SET syncStatus = 'synced'") }
}

func fetchAll<T: FetchableRecord & TableRecord>(_ database: AppDatabase, _ type: T.Type) throws -> [T] {
    try database.reader.read { try T.fetchAll($0) }
}
