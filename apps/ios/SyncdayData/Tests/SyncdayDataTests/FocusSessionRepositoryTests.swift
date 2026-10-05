import SyncdayCore
import GRDB
import Testing
@testable import SyncdayData

struct FocusSessionRepositoryTests {
    let database = try! AppDatabase.inMemory()
    var sessions: FocusSessionRepository { FocusSessionRepository(database) }

    @Test func recordsOnlyStretchesWithMinutes() async throws {
        for minutes in [0, -3, 25] {
            try await sessions.record(FocusRecord(
                activityId: "a1", ruleId: nil, date: "2026-08-25", startedAt: "2026-08-25T09:00:00.000Z", minutes: minutes
            ))
        }
        let recorded = try await database.reader.read { try FocusSessionRepository.since("2026-08-25").fetchAll($0) }
        #expect(recorded.map(\.minutes) == [25])
        #expect(try syncStatusOf(database, "focusSessions", recorded[0].id) == "pending")
        #expect(try await database.reader.read { try FocusSessionRepository.since("2026-08-26").fetchCount($0) } == 0)
    }
}
