import SyncdayCore
import Foundation

/// Signing in and out. The Apple and Google sheets live in the app; this only
/// takes the tokens they hand back.
public struct AuthService: Sendable {
    /// How long signing out waits for edits still on their way to the server.
    static let flushLimit: Duration = .seconds(5)

    private let database: AppDatabase
    private let api: APIClient
    private let syncEngine: SyncEngine
    private let storage: any KeyValueStore
    private let pushTokens: PushTokenEndpoints

    public init(
        database: AppDatabase, api: APIClient, syncEngine: SyncEngine, storage: any KeyValueStore,
        pushTokens: PushTokenEndpoints
    ) {
        self.database = database
        self.api = api
        self.syncEngine = syncEngine
        self.storage = storage
        self.pushTokens = pushTokens
    }

    private var accounts: AccountStore { AccountStore(storage) }
    private var device: DeviceIdentity { DeviceIdentity(storage) }

    /// Known to have no session, rather than unable to tell yet.
    public var isSignedOut: Bool { api.isSignedOut }

    /// Apple hands the name over on the first authorization only, so it has to be
    /// forwarded now or it is lost for good.
    public func signInWithApple(_ apple: AppleSignIn) async throws -> Account {
        let account = try await establish("/v1/auth/apple", AppleBody(
            identityToken: apple.identityToken, nonce: apple.nonce, authorizationCode: apple.authorizationCode,
            firstName: apple.firstName, lastName: apple.lastName, deviceId: device.id()
        ))
        AppleUserStore(storage).write(apple.user)
        return account
    }

    public func signInWithGoogle(idToken: String) async throws -> Account {
        try await establish("/v1/auth/google", GoogleBody(idToken: idToken, deviceId: device.id()))
    }

    /// Creating an account with an address; Apple and Google have no separate step.
    public func register(email: String, password: String) async throws -> Account {
        try await establish("/v1/auth/register", CredentialsBody(email: normaliseEmail(email), password: password, deviceId: device.id()))
    }

    public func login(email: String, password: String) async throws -> Account {
        try await establish("/v1/auth/login", CredentialsBody(email: normaliseEmail(email), password: password, deviceId: device.id()))
    }

    /// Edits not sent yet get one short chance to reach the server, then the
    /// session ends and nothing of the account stays on the device.
    public func signOut() async {
        await waitAtMost(Self.flushLimit) { [syncEngine] in _ = await syncEngine.syncNow() }
        await pushTokens.forget()
        if let refreshToken = await api.currentRefreshToken() {
            try? await api.send(.post, "/v1/auth/logout", body: ["refreshToken": refreshToken], authenticated: false)
        }
        await endSession()
    }

    /// Irreversible. The server removes the account first; only once it has
    /// does anything of it leave this device, so a refused proof changes nothing.
    public func deleteAccount(_ proof: DeletionProof) async throws {
        try await api.send(.delete, "/v1/me", body: proof)
        await endSession()
    }

    /// However the session ended, by choice or because the server refused it:
    /// the tokens, the push registration and the account's data all go.
    public func endSession() async {
        pushTokens.forgetLocally()
        await api.forgetSession()
        let local = LocalAccountData(database: database, storage: storage)
        await local.erase()
        Task { [syncEngine] in
            await syncEngine.duringAccountSwitch { await local.eraseUnowned() }
        }
    }

    private func establish(_ path: String, _ body: some Encodable & Sendable) async throws -> Account {
        let session = try await api.send(.post, path, body: body, authenticated: false, as: SessionResponse.self)
        return try await syncEngine.duringAccountSwitch { [api, accounts, database] in
            // The identity moves first. A sync that slips through afterwards is at
            // worst redundant; one that ran before would carry the outgoing
            // account's tokens.
            await api.store(Tokens(accessToken: session.accessToken, refreshToken: session.refreshToken))
            accounts.write(session.user)
            // Asked of the database rather than of app storage: the two can be
            // cleared separately, and a schedule with no record of whose it is must
            // not be handed to whoever signs in next.
            try await database.writer.write { try AccountData.adopt($0, userId: session.user.id) }
            return session.user
        }
    }
}

/// Waits for `work` no longer than `limit`; the work itself carries on.
private func waitAtMost(_ limit: Duration, for work: @escaping @Sendable () async -> Void) async {
    let (finished, signal) = AsyncStream.makeStream(of: Void.self)
    Task {
        await work()
        signal.yield()
    }
    let timer = Task {
        try? await Task.sleep(for: limit)
        signal.yield()
    }
    defer { timer.cancel() }
    for await _ in finished { break }
}

private struct SessionResponse: Decodable, Sendable {
    let accessToken: String
    let refreshToken: String
    let user: Account
}

private struct AppleBody: Encodable, Sendable {
    let identityToken: String
    let nonce: String
    let authorizationCode: String?
    let firstName: String?
    let lastName: String?
    let deviceId: String
}

private struct GoogleBody: Encodable, Sendable {
    let idToken: String
    let deviceId: String
}

private struct CredentialsBody: Encodable, Sendable {
    let email: String
    let password: String
    let deviceId: String
}
