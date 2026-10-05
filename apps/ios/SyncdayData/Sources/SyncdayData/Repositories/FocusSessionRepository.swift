import SyncdayCore
import GRDB

public struct FocusRecord: Hashable, Sendable {
    public var activityId: Id?
    public var ruleId: Id?
    public var date: LocalDate
    public var startedAt: Timestamp
    public var minutes: Int

    public init(activityId: Id?, ruleId: Id?, date: LocalDate, startedAt: Timestamp, minutes: Int) {
        self.activityId = activityId
        self.ruleId = ruleId
        self.date = date
        self.startedAt = startedAt
        self.minutes = minutes
    }
}

public struct FocusSessionRepository: Sendable {
    private let database: AppDatabase

    public init(_ database: AppDatabase) {
        self.database = database
    }

    public static func since(_ date: LocalDate) -> QueryInterfaceRequest<FocusSession> {
        FocusSession.all().live().filter(Column("date") >= date)
    }

    public func record(_ record: FocusRecord) async throws {
        guard record.minutes > 0 else { return }
        try await database.writer.write { db in
            let now = timestamp()
            try db.savePending(
                FocusSession(
                    id: newId(), activityId: record.activityId, ruleId: record.ruleId, date: record.date,
                    startedAt: record.startedAt, minutes: record.minutes, createdAt: now, updatedAt: now
                ),
                now: now
            )
        }
    }
}
