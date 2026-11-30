import SyncdayCore
import Foundation
import GRDB
import Testing
@testable import SyncdayData

struct NotificationPlannerTests {
    let database = try! AppDatabase.inMemory()
    /// 2026-10-05 is a Monday; 08:00 on the device's clock.
    let now = toInstant("2026-10-05", 480, in: .current)

    private func plan(
        _ plan: Plan = .free, viewer: Id? = "me", nudge: EmptyDayNudge? = nil
    ) async throws -> [PlannedNotification] {
        let context = NotificationContext(viewerId: viewer, plan: plan, focus: nil, nudge: nudge, now: now)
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

    @Test func remindsAboutTheFreeFewPersonalHabitsAndEveryOneOnPro() async throws {
        var ids: [Id] = []
        for (index, name) in ["Water", "Stretch", "Read", "Journal"].enumerated() {
            let draft = HabitDraft(
                name: name, symbol: "drop", color: .blue, kind: .water, unit: .ml, target: 2000, step: 250, windowFrom: 480,
                windowTo: 1320
            )
            let habit = try await HabitRepository(database).create(draft, audience: HabitAudience(), sortOrder: index)
            try await HabitRepository(database).update(habit.id) { $0.remindEveryMin = 60 }
            ids.append(habit.id)
        }
        let reminded = { (planned: [PlannedNotification]) in Set(planned.filter { $0.kind == .habit }.compactMap { $0.data["habitId"] }) }
        let free = reminded(try await plan(.free))
        #expect(free.count == freeHabitLimit)
        #expect(free.isSubset(of: Set(ids)))
        #expect(reminded(try await plan(.pro)) == Set(ids))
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

    private let everyMorning = EmptyDayNudge(
        enabled: true, minute: 600, weekdays: .all,
        messages: [NudgeMessage(title: NudgeText(en: "Good morning ☀️"), body: NudgeText(en: "Plan your day."))]
    )

    private func nudgedDates(_ planned: [PlannedNotification]) -> [String] {
        planned.filter { $0.kind == .nudge }.compactMap { $0.data["date"] }
    }

    @Test func nudgesOnlyTheDaysWithNothingOfTheViewersOwn() async throws {
        try await database.writer.write { db in
            try db.savePending(activity())
            try db.savePending(rule(id: "workdays"))
        }
        #expect(nudgedDates(try await plan(nudge: everyMorning)) == ["2026-10-10", "2026-10-11"])
        #expect(nudgedDates(try await plan(nudge: nil)).isEmpty)

        try await database.writer.write { db in
            try db.savePending(rule(id: "workdays").with { $0.assigneeId = "someone" })
        }
        #expect(nudgedDates(try await plan(nudge: everyMorning)).count == 7)
    }

    @Test func leavesTheMorningsTheBriefingCoversToIt() async throws {
        try await database.writer.write { db in try AccountData.adopt(db, userId: "me") }
        try await SettingsRepository(database).update { $0.briefingMinute = 600 }
        let dates = nudgedDates(try await plan(.pro, nudge: everyMorning))
        #expect(dates.first == "2026-10-07")
        #expect(dates.count == 5)
        #expect(nudgedDates(try await plan(.free, nudge: everyMorning)).count == 7)
    }
}
