import SyncdayCore

/// Invitations addressed to the signed-in account.
public struct InviteEndpoints: Sendable {
    private let api: APIClient

    public init(api: APIClient) {
        self.api = api
    }

    /// Only what is addressed to a verified address; an unverified one sees none.
    public func pending() async throws -> [GroupInvite] {
        try await api.send(.get, "/v1/invites/pending", as: InviteList.self).invites
    }

    /// Used when a share link is opened; the token is proof on its own.
    public func accept(token: String) async throws -> GroupInvite {
        try await api.send(.post, "/v1/invites/accept", body: ["token": token])
    }

    public func accept(inviteId: Id) async throws -> GroupInvite {
        try await api.send(.post, "/v1/invites/\(inviteId)/accept")
    }

    public func decline(inviteId: Id) async throws {
        try await api.send(.post, "/v1/invites/\(inviteId)/decline")
    }
}

private struct InviteList: Decodable {
    let invites: [GroupInvite]
}
