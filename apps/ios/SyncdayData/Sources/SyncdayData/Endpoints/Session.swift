import Observation

/// The signed-in account, held once for the whole app. Everything that has to
/// know whose events these are — the author badge, group roles, edit rights —
/// reads it from here rather than hitting storage again.
@MainActor @Observable
public final class Session {
    public private(set) var account: Account?
    private let accounts: AccountStore
    private let endpoints: AccountEndpoints
    private let auth: AuthService

    public init(accounts: AccountStore, endpoints: AccountEndpoints, auth: AuthService) {
        self.accounts = accounts
        self.endpoints = endpoints
        self.auth = auth
        account = accounts.read()
    }

    /// The signed-in account's id, or nil before sign-in completes.
    public var viewerId: String? { account?.id }

    public func refresh() async {
        // Offline or expired: the stored account stays good enough to render.
        guard let fresh = try? await endpoints.me() else { return }
        adopt(fresh)
    }

    /// Stored as well as held, so a step finished just before the app is closed
    /// does not come back on the next launch.
    public func adopt(_ next: Account) {
        account = next
        accounts.write(next)
    }

    public func signOut() async {
        await auth.signOut()
        account = nil
    }

    public func deleteAccount() async throws {
        try await auth.deleteAccount()
        account = nil
    }

    /// For `APIClient`'s `onSignedOut`: the server refused the refresh token.
    public func sessionEnded() {
        accounts.clear()
        account = nil
    }
}
