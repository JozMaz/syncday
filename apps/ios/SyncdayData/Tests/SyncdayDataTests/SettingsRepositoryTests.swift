import SyncdayCore
import Foundation
import GRDB
import Testing
@testable import SyncdayData

struct SettingsRepositoryTests {
    let database = try! AppDatabase.inMemory()
    var settings: SettingsRepository { SettingsRepository(database) }

    @Test func fallsBackToTheDefaultsWithTheDevicesTimeZone() async throws {
        let current = try await settings.current()
        #expect(current == UserSettings(timeZone: TimeZone.current.identifier))
    }

    @Test func updatesTheRowKeyedByTheAccount() async throws {
        try await database.writer.write { db in try AccountData.adopt(db, userId: "alice") }
        try await settings.update { $0.briefingMinute = 420 }
        try await settings.update { $0.quietHours.enabled = true }

        let record = try #require(try await database.reader.read { try SettingsRecord.fetchOne($0, key: "alice") })
        #expect(record.briefingMinute == 420)
        #expect(record.quietHoursEnabled)
        #expect(try syncStatusOf(database, "userSettings", "alice") == "pending")
        let current = try await settings.current()
        #expect(current.briefingMinute == 420)
        #expect(current.timeZone == TimeZone.current.identifier)
    }

    @Test func keepsTheCreationStampOfAnExistingRow() async throws {
        try await database.writer.write { db in
            try AccountData.adopt(db, userId: "alice")
            try SettingsRecord(id: "alice", settings: UserSettings(timeZone: "UTC"), createdAt: "2026-01-01T00:00:00.000Z", updatedAt: "2026-01-01T00:00:00.000Z").insert(db)
        }
        try await settings.update { $0.themeMode = .dark }
        let record = try #require(try await database.reader.read { try SettingsRecord.fetchOne($0, key: "alice") })
        #expect(record.createdAt == "2026-01-01T00:00:00.000Z")
        #expect(record.updatedAt > record.createdAt)
        #expect(record.themeMode == .dark)
    }

    @Test func doesNothingWithoutAnAccount() async throws {
        try await settings.update { $0.briefingMinute = 420 }
        #expect(try fetchAll(database, SettingsRecord.self).isEmpty)
    }
}
