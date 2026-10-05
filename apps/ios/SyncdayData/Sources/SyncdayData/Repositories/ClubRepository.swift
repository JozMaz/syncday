import SyncdayCore
import GRDB

public struct ClubRepository: Sendable {
    private let database: AppDatabase

    public init(_ database: AppDatabase) {
        self.database = database
    }

    public static func responses() -> QueryInterfaceRequest<EventResponse> {
        EventResponse.all().live()
    }

    public static func notes() -> QueryInterfaceRequest<GroupNote> {
        GroupNote.all().live().order(Column("createdAt").desc)
    }

    /// One answer per person per occurrence: changing it updates the row.
    public func answer(
        _ ruleId: Id, on occurrenceDate: LocalDate, groupId: Id, _ answer: RsvpAnswer, viewerId: Id?
    ) async throws {
        try await database.writer.write { db in
            let authorId = Column("authorId")
            let mine = viewerId.map { authorId == nil || authorId == $0 } ?? (authorId == nil)
            let existing = try EventResponse
                .filter(Column("ruleId") == ruleId && Column("occurrenceDate") == occurrenceDate && mine)
                .fetchOne(db)
            if let existing {
                try db.edit(EventResponse.self, existing.id) { row in
                    row.answer = answer
                    row.deletedAt = nil
                }
                return
            }
            let now = timestamp()
            try db.savePending(
                EventResponse(
                    id: newId(), ruleId: ruleId, occurrenceDate: occurrenceDate, answer: answer, groupId: groupId,
                    createdAt: now, updatedAt: now
                ),
                now: now
            )
        }
    }

    public func post(_ groupId: Id, text: String) async throws {
        try await database.writer.write { db in
            let now = timestamp()
            try db.savePending(GroupNote(id: newId(), groupId: groupId, text: text, createdAt: now, updatedAt: now), now: now)
        }
    }
}
