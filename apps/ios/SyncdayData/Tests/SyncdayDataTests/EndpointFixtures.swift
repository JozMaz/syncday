import Foundation
@testable import SyncdayData

enum EndpointFixtures {
    static func account(id: String = "u1", email: String? = "eva@example.com") -> [String: Any] {
        [
            "id": id, "email": email as Any? ?? NSNull(), "firstName": "Eva", "lastName": NSNull(), "avatarUrl": NSNull(),
            "color": "teal", "emailVerified": true, "onboarded": false, "plan": "free", "accountType": NSNull(),
        ]
    }

    static func session(userId: String = "u1") -> [String: Any] {
        ["accessToken": "a-\(userId)", "refreshToken": "r-\(userId)", "user": account(id: userId)]
    }

    static var group: [String: Any] {
        [
            "id": "g1", "name": "Club", "ownerId": "u1", "eventPolicy": "everyone", "ownerPlan": "pro",
            "workFrom": NSNull(), "workTo": NSNull(), "createdAt": "2026-10-01T10:00:00.000Z",
            "updatedAt": "2026-10-01T10:00:00.000Z", "deletedAt": NSNull(),
        ]
    }

    static func member(id: String = "m1", userId: String = "u1", role: String = "owner") -> [String: Any] {
        [
            "id": id, "groupId": "g1", "userId": userId, "role": role, "shareBusy": false,
            "createdAt": "2026-10-01T10:00:00.000Z", "updatedAt": "2026-10-01T10:00:00.000Z", "deletedAt": NSNull(),
        ]
    }

    static var invite: [String: Any] {
        [
            "id": "i1", "groupId": "g1", "groupName": "Club", "email": "eva@example.com", "invitedByName": "Ann",
            "role": "member", "status": "pending", "expiresAt": "2026-10-15T10:00:00.000Z", "createdAt": "2026-10-01T10:00:00.000Z",
        ]
    }
}

extension StubServer.Request {
    var body: [String: Any]? { json as? [String: Any] }
}
