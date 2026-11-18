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
    private var isEnding = false

    public init(accounts: AccountStore, endpoints: AccountEndpoints, auth: AuthService) {
        self.accounts = accounts
        self.endpoints = endpoints
        self.auth = auth
        // An account whose session is gone never draws; `reconcile` clears it away.
        account = auth.isSignedOut ? nil : accounts.read()
    }

    /// The signed-in account's id, or nil before sign-in completes.
    public var viewerId: String? { account?.id }

    public func refresh() async {
        // Offline or expired: the stored account stays good enough to render.
        guard let fresh = try? await endpoints.me() else { return }
        adopt(fresh)
    }

    /// After a purchase, restore or redeemed code: the server asks the store at
    /// once, so the account and its groups carry the new plan straight away.
    /// If that cannot be done, the account is read back as it is.
    public func syncPlan() async {
        guard let fresh = try? await endpoints.syncPlan() else { return await refresh() }
        adopt(fresh)
    }

    /// Stored as well as held, so a step finished just before the app is closed
    /// does not come back on the next launch.
    public func adopt(_ next: Account) {
        account = next
        accounts.write(next)
    }

    public func signOut() async {
        await ending { await auth.signOut() }
    }

    public func deleteAccount(_ proof: IdentityProof) async throws {
        try await ending { try await auth.deleteAccount(proof) }
    }

    /// For `APIClient`'s `onSignedOut`: the server refused the refresh token, or
    /// a request found no session. Ignored while a sign-out is already under way
    /// or once a sign-in has stored a new session.
    public func sessionEnded() async {
        guard !isEnding, auth.isSignedOut else { return }
        await ending { await auth.endSession() }
    }

    /// The stored account and the Keychain session have to agree at launch:
    /// tokens with no account (the Keychain outlives a reinstall) are dropped,
    /// and an account whose tokens are gone is signed out.
    public func reconcile() async {
        guard !isEnding, account == nil || auth.isSignedOut else { return }
        await ending { await auth.endSession() }
    }

    private func ending(_ work: () async throws -> Void) async rethrows {
        isEnding = true
        defer { isEnding = false }
        try await work()
        account = nil
    }
}
