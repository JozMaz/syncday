import SyncdayCore
import GRDB

extension ClubRepository {
    /// The newest notes posted to one group.
    public static func notes(_ db: Database, in groupId: Id, limit: Int) throws -> [GroupNote] {
        try notes().filter(Column("groupId") == groupId).limit(limit).fetchAll(db)
    }
}
