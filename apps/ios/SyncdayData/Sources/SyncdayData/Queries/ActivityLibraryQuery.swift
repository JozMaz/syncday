import SyncdayCore
import GRDB

extension ActivityRepository {
    /// The whole library for the Activities tab and the editor: personal and
    /// shared, hidden ones included, in the order people arranged them.
    public static func library(_ db: Database) throws -> [Activity] {
        try active().fetchAll(db)
    }
}
