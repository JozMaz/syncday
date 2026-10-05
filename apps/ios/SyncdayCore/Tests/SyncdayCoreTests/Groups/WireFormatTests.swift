import Foundation
import Testing
@testable import SyncdayCore

/// The push endpoint upserts only the keys it is sent, so a cleared field has to
/// travel as an explicit null or the server keeps the old value.
struct GroupsWireFormatTests {
    private func json(_ value: some Encodable) throws -> [String: Any] {
        try JSONSerialization.jsonObject(with: JSONEncoder().encode(value)) as! [String: Any]
    }

    @Test func writesNilFieldsOfAnAnswerAsNull() throws {
        let response = EventResponse(
            id: "r1", ruleId: "practice", occurrenceDate: "2026-10-01", answer: .going,
            createdAt: "2026-09-29T10:00:00.000Z", updatedAt: "2026-09-29T10:00:00.000Z"
        )
        let object = try json(response)
        #expect(object["groupId"] is NSNull)
        #expect(object["authorId"] is NSNull)
        #expect(object["deletedAt"] is NSNull)
        #expect(object["occurrenceDate"] as? String == "2026-10-01")
        #expect(object["answer"] as? String == "going")
    }

    @Test func writesNilFieldsOfANoteAsNull() throws {
        let note = GroupNote(id: "n1", text: "No practice", createdAt: "t", updatedAt: "t")
        let object = try json(note)
        #expect(Set(object.keys) == ["id", "groupId", "authorId", "text", "createdAt", "updatedAt", "deletedAt"])
        #expect(object["groupId"] is NSNull)
    }

    @Test func readsAPulledGroupWithExtraColumns() throws {
        let body = """
        {"id":"g1","name":"Club","ownerId":"u1","eventPolicy":"editors","ownerPlan":"pro",
         "workFrom":null,"workTo":null,"createdAt":"2026-09-01T10:00:00.000Z",
         "updatedAt":"2026-09-01T10:00:00.000Z","deletedAt":null,"inviteCode":"x"}
        """
        let group = try JSONDecoder().decode(ScheduleGroup.self, from: Data(body.utf8))
        #expect(group.eventPolicy == .editors)
        #expect(group.ownerPlan == .pro)
        #expect(group.workFrom == nil)
    }

    @Test func roundTripsAProfile() throws {
        let profile = Profile(id: "u1", firstName: "Josh", color: .teal, updatedAt: "t")
        let data = try JSONEncoder().encode(profile)
        #expect(try JSONDecoder().decode(Profile.self, from: data) == profile)
        #expect(try json(profile)["email"] is NSNull)
    }
}
