import SyncdayCore
import Foundation

public struct MemberAvailability: Decodable, Hashable, Sendable {
    public let userId: Id
    public let shareBusy: Bool
    public let busy: [BusyBlock]
}

public struct GroupAvailability: Decodable, Hashable, Sendable {
    public let date: LocalDate
    public let members: [MemberAvailability]
}

public struct MemberProgressCounts: Decodable, Hashable, Sendable {
    public let userId: Id
    public let planned: Int
    public let done: Int
    public let missed: Int
}

public struct TeamProgress: Decodable, Hashable, Sendable {
    public let from: LocalDate
    public let to: LocalDate
    public let days: Int
    public let members: [MemberProgressCounts]
}

/// Pro team views of a group: who is busy when, and planned against done.
public struct TeamEndpoints: Sendable {
    private let api: APIClient

    public init(api: APIClient) {
        self.api = api
    }

    public func availability(groupId: Id, date: LocalDate) async throws -> GroupAvailability {
        try await api.send(.get, "/v1/groups/\(groupId)/availability", query: [URLQueryItem(name: "date", value: date.description)])
    }

    public func progress(groupId: Id, from: LocalDate, to: LocalDate) async throws -> TeamProgress {
        try await api.send(.get, "/v1/groups/\(groupId)/progress", query: [
            URLQueryItem(name: "from", value: from.description), URLQueryItem(name: "to", value: to.description),
        ])
    }

    @discardableResult
    public func setShareBusy(groupId: Id, _ shareBusy: Bool) async throws -> Bool {
        try await api.send(.patch, "/v1/groups/\(groupId)/sharing", body: ["shareBusy": shareBusy], as: ShareBusy.self).shareBusy
    }
}

private struct ShareBusy: Decodable {
    let shareBusy: Bool
}
