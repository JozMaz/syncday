import Foundation
import Testing
@testable import SyncdayCore

/// Every stored property must reach the JSON, nil ones as explicit nulls, or a
/// field added later and missed in `encode(to:)` would silently stop syncing.
private func expectEveryFieldEncoded(_ value: some Encodable) throws {
    let object = try JSONSerialization.jsonObject(with: JSONEncoder().encode(value)) as! [String: Any]
    let properties = Set(Mirror(reflecting: value).children.compactMap(\.label))
    #expect(Set(object.keys) == properties)
}

struct DomainWireFormatTests {
    @Test func activity() throws {
        try expectEveryFieldEncoded(makeActivity())
    }

    @Test func rule() throws {
        try expectEveryFieldEncoded(makeRule())
    }

    @Test func override() throws {
        try expectEveryFieldEncoded(makeOverride())
    }

    @Test func reminder() throws {
        try expectEveryFieldEncoded(makeReminder())
    }

    @Test func mark() throws {
        try expectEveryFieldEncoded(
            OccurrenceMark(id: "m", ruleId: "r", occurrenceDate: "2026-08-24", outcome: .done, createdAt: "t", updatedAt: "t")
        )
    }

    @Test func checklistItem() throws {
        try expectEveryFieldEncoded(ChecklistItem(id: "c", ruleId: "r", text: "x", sortOrder: 0, createdAt: "t", updatedAt: "t"))
    }

    @Test func settings() throws {
        try expectEveryFieldEncoded(UserSettings(timeZone: "Europe/Prague"))
    }

    @Test func focusSession() throws {
        try expectEveryFieldEncoded(FocusSession(id: "f", date: "2026-08-24", startedAt: "t", minutes: 25, createdAt: "t", updatedAt: "t"))
    }

    @Test func settingsRecord() throws {
        try expectEveryFieldEncoded(
            SettingsRecord(id: "u", settings: UserSettings(timeZone: "Europe/Prague"), createdAt: "t", updatedAt: "t")
        )
    }

    @Test func settingsRecordRoundTripsTheDomainSettings() {
        let settings = UserSettings(
            quietHours: QuietHours(enabled: true, fromMinute: 1300, toMinute: 420), briefingMinute: 450,
            timeZone: "Europe/Prague"
        )
        let record = SettingsRecord(id: "u", settings: settings, createdAt: "t", updatedAt: "t")
        #expect(record.settings(timeZone: "Europe/Prague") == settings)
    }

    @Test func clearedUntilDateTravelsAsNull() throws {
        let object = try JSONSerialization.jsonObject(with: JSONEncoder().encode(makeRule())) as! [String: Any]
        #expect(object["untilDate"] is NSNull)
        #expect(object["byWeekday"] is NSNull)
        #expect(object["startDate"] as? String == "2026-08-24")
    }

    @Test func weekdayMaskTravelsAsTheServerBitmask() throws {
        let object = try JSONSerialization.jsonObject(
            with: JSONEncoder().encode(makeRule(byWeekday: .workdays))
        ) as! [String: Any]
        #expect(object["byWeekday"] as? Int == 0b011_1110)
    }
}
