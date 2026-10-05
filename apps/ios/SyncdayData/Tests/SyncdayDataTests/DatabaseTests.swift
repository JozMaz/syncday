import SyncdayCore
import GRDB
import Testing
@testable import SyncdayData

func rule(id: Id = "r1", groupId: Id? = nil, updatedAt: Timestamp = "2026-09-01T10:00:00.000Z") -> ScheduleRule {
    ScheduleRule(
        id: id, activityId: "a1", startMinute: 540, durationMin: 60, freq: .weekly, byWeekday: .workdays,
        startDate: "2026-08-24", groupId: groupId, createdAt: updatedAt, updatedAt: updatedAt
    )
}

func activity(id: Id = "a1", name: String = "Work", groupId: Id? = nil, updatedAt: Timestamp = "2026-09-01T10:00:00.000Z") -> Activity {
    Activity(
        id: id, name: name, symbol: "laptopcomputer", color: .blue, defaultDurationMin: 60, sortOrder: 0,
        groupId: groupId, createdAt: updatedAt, updatedAt: updatedAt
    )
}

struct DatabaseTests {
    @Test func storesDatesEnumsAndMasksAsPlainColumns() throws {
        let database = try AppDatabase.inMemory()
        try database.writer.write { db in
            try rule().insert(db)
            let row = try Row.fetchOne(db, sql: "SELECT startDate, freq, byWeekday, untilDate, syncStatus FROM scheduleRules")!
            #expect(row["startDate"] as String == "2026-08-24")
            #expect(row["freq"] as String == "weekly")
            #expect(row["byWeekday"] as Int == WeekdayMask.workdays.rawValue)
            #expect(row["untilDate"] as String? == nil)
            #expect(row["syncStatus"] as String == "pending")
        }
    }

    @Test func roundTripsEveryRecordType() throws {
        let database = try AppDatabase.inMemory()
        let settings = SettingsRecord(id: "u1", settings: UserSettings(briefingMinute: 420, timeZone: "UTC"), createdAt: "t", updatedAt: "t")
        try database.writer.write { db in
            try rule().insert(db)
            try settings.insert(db)
            #expect(try ScheduleRule.fetchOne(db, key: "r1") == rule())
            #expect(try SettingsRecord.fetchOne(db, key: "u1") == settings)
        }
    }

    @Test func adoptingAnotherAccountWipesEveryTable() throws {
        let database = try AppDatabase.inMemory()
        try database.writer.write { db in
            try AccountData.adopt(db, userId: "alice")
            try activity().insert(db)
            try LocalState.write(db, .syncCursor, "2026-09-01T00:00:00.000Z")
            try AccountData.adopt(db, userId: "bob")
            #expect(try Activity.fetchCount(db) == 0)
            #expect(try LocalState.read(db, .dataOwner) == "bob")
            #expect(try LocalState.read(db, .syncCursor) == nil)
        }
    }

    @Test func adoptingTheSameAccountKeepsItsRows() throws {
        let database = try AppDatabase.inMemory()
        try database.writer.write { db in
            try AccountData.adopt(db, userId: "alice")
            try activity().insert(db)
            try AccountData.adopt(db, userId: "alice")
            #expect(try Activity.fetchCount(db) == 1)
        }
    }

    @Test func leavingAGroupPurgesItsRowsButKeepsPersonalOnes() throws {
        let database = try AppDatabase.inMemory()
        try database.writer.write { db in
            try activity(id: "mine").insert(db)
            try activity(id: "kept", groupId: "g1").insert(db)
            try activity(id: "gone", groupId: "g2").insert(db)
            try AccountData.purgeLeftGroups(db, keeping: ["g1"])
            #expect(try String.fetchAll(db, sql: "SELECT id FROM activities ORDER BY id") == ["kept", "mine"])
            try AccountData.purgeLeftGroups(db, keeping: [])
            #expect(try String.fetchAll(db, sql: "SELECT id FROM activities") == ["mine"])
        }
    }

    @Test func seedsPresetsAndSettingsOnlyForAnEmptyAccount() throws {
        let database = try AppDatabase.inMemory()
        try database.writer.write { db in
            try AccountData.seedIfEmpty(db, userId: "u1")
            #expect(try Activity.fetchCount(db) == activityPresets.count)
            #expect(try SettingsRecord.fetchOne(db, key: "u1") != nil)
            try AccountData.seedIfEmpty(db, userId: "u1")
            #expect(try Activity.fetchCount(db) == activityPresets.count)
        }
    }

    @Test func dropsPersonalPlansWhoseActivityIsGone() throws {
        let database = try AppDatabase.inMemory()
        try database.writer.write { db in
            var gone = activity()
            gone.deletedAt = "2026-09-02T00:00:00.000Z"
            try gone.insert(db)
            try rule().insert(db)
            try AccountData.dropOrphanedPlans(db)
            #expect(try ScheduleRule.fetchOne(db, key: "r1")?.deletedAt != nil)
        }
    }
}
