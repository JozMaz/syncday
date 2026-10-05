import SyncdayCore
import Foundation

/// Signing in and out. The Apple and Google sheets live in the app; this only
/// takes the tokens they hand back.
public struct AuthService: Sendable {
    private let database: AppDatabase
    private let api: APIClient
    private let syncEngine: SyncEngine
    private let accounts: AccountStore
    private let device: DeviceIdentity
    private let pushTokens: PushTokenEndpoints

    public init(
        database: AppDatabase, api: APIClient, syncEngine: SyncEngine, accounts: AccountStore,
        device: DeviceIdentity, pushTokens: PushTokenEndpoints
    ) {
        self.database = database
        self.api = api
        self.syncEngine = syncEngine
        self.accounts = accounts
        self.device = device
        self.pushTokens = pushTokens
    }

    /// Apple hands the name over on the first authorization only, so it has to be
    /// forwarded now or it is lost for good.
    public func signInWithApple(identityToken: String, firstName: String?, lastName: String?) async throws -> Account {
        try await establish("/v1/auth/apple", AppleBody(
            identityToken: identityToken, firstName: firstName, lastName: lastName, deviceId: device.id()
        ))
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

    /// The local rows stay: `AccountData.adopt` wipes them only when somebody else
    /// signs in next, so signing back in to the same account loses nothing.
    public func signOut() async {
        await pushTokens.forget()
        if let refreshToken = await api.currentRefreshToken() {
            try? await api.send(.post, "/v1/auth/logout", body: ["refreshToken": refreshToken], authenticated: false)
        }
        await api.forgetSession()
        accounts.clear()
    }

    /// Irreversible. The server removes the account first; only once it has
    /// does anything of it leave this device, so a failed request changes nothing.
    public func deleteAccount() async throws {
        await pushTokens.forget()
        try await api.send(.delete, "/v1/me")
        await api.forgetSession()
        accounts.clear()
        try await database.writer.write { try AccountData.wipe($0) }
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

private struct SessionResponse: Decodable, Sendable {
    let accessToken: String
    let refreshToken: String
    let user: Account
}

private struct AppleBody: Encodable, Sendable {
    let identityToken: String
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
