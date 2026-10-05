import SyncdayCore
import Foundation
import GRDB
import Testing
@testable import SyncdayData

struct NotificationPlannerTests {
    let database = try! AppDatabase.inMemory()
    /// 2026-10-05 is a Monday; 08:00 on the device's clock.
    let now = toInstant("2026-10-05", 480, in: .current)

    private func plan(_ plan: Plan = .free, viewer: Id? = "me") async throws -> [PlannedNotification] {
        let context = NotificationContext(viewerId: viewer, plan: plan, focus: nil, now: now)
        return try await database.reader.read { try NotificationPlanner.plan($0, context) }
    }

    @Test func remindsBeforeTheViewersOwnEventsOnly() async throws {
        try await database.writer.write { db in
            try db.savePending(activity())
            try db.savePending(rule(id: "mine"))
            try db.savePending(rule(id: "theirs").with { $0.assigneeId = "someone" })
        }
        let planned = try await plan()
        #expect(planned.contains { $0.data["ruleId"] == "mine" && $0.data["date"] == "2026-10-05" })
        #expect(!planned.contains { $0.data["ruleId"] == "theirs" })
        #expect(planned.first?.fireAt == toInstant("2026-10-05", 535, in: .current))
    }

    @Test func keepsPersonalHabitRemindersForPro() async throws {
        let draft = HabitDraft(
            name: "Water", symbol: "drop", color: .blue, kind: .water, unit: .ml, target: 2000, step: 250, windowFrom: 480,
            windowTo: 1320
        )
        let habit = try await HabitRepository(database).create(draft, audience: HabitAudience(), sortOrder: 0)
        try await HabitRepository(database).update(habit.id) { $0.remindEveryMin = 60 }
        #expect(try await plan(.free).allSatisfy { $0.kind != .habit })
        #expect(try await plan(.pro).contains { $0.kind == .habit })
    }

    @Test func leavesTheRecapsToPro() async throws {
        try await database.writer.write { db in
            try AccountData.adopt(db, userId: "me")
            try db.savePending(activity())
            try db.savePending(rule())
        }
        try await SettingsRepository(database).update { $0.briefingMinute = 600 }
        #expect(try await plan(.free).allSatisfy { $0.kind != .digest })
        #expect(try await plan(.pro).contains { $0.kind == .digest })
    }
}
