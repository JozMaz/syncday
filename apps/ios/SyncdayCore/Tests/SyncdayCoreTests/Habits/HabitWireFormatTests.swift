import Foundation
import Testing
@testable import SyncdayCore

/// The push endpoint upserts only the keys it is sent, so a cleared field has to
/// travel as an explicit null or the server keeps the old value.
struct HabitsWireFormatTests {
    private func json(_ value: some Encodable) throws -> [String: Any] {
        try JSONSerialization.jsonObject(with: JSONEncoder().encode(value)) as! [String: Any]
    }

    @Test func writesNilFieldsOfAHabitAsNull() throws {
        let object = try json(makeHabit(remindEveryMin: nil))
        #expect(object["remindEveryMin"] is NSNull)
        #expect(object["byWeekday"] is NSNull)
        #expect(object["groupId"] is NSNull)
        #expect(object["authorId"] is NSNull)
        #expect(object["assigneeId"] is NSNull)
        #expect(object["deletedAt"] is NSNull)
        #expect(object["kind"] as? String == "water")
        #expect(object["unit"] as? String == "ml")
    }

    @Test func writesAWeekdayMaskAsItsBits() throws {
        let object = try json(makeHabit(byWeekday: WeekdayMask(.tuesday)))
        #expect(object["byWeekday"] as? Int == 4)
    }

    @Test func writesNilFieldsOfALogAsNull() throws {
        let object = try json(makeLog())
        #expect(Set(object.keys) == [
            "id", "habitId", "date", "amount", "minute", "groupId", "authorId",
            "createdAt", "updatedAt", "deletedAt",
        ])
        #expect(object["authorId"] is NSNull)
        #expect(object["date"] as? String == "2026-09-29")
    }

    @Test func roundTripsAHabit() throws {
        let habit = makeHabit(byWeekday: WeekdayMask(.monday), groupId: "fam")
        let data = try JSONEncoder().encode(habit)
        #expect(try JSONDecoder().decode(Habit.self, from: data) == habit)
    }
}
