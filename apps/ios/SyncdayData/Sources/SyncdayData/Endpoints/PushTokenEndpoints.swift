import SyncdayCore
import Foundation

/// Registers this device's APNs token with the account, so the server can reach it.
public struct PushTokenEndpoints: Sendable {
    static let key = "push.registeredToken"
    private let api: APIClient
    private let storage: any KeyValueStore

    public init(api: APIClient, storage: any KeyValueStore) {
        self.api = api
        self.storage = storage
    }

    /// `<account id>:<token>` as the server was last told, so a launch doesn't
    /// resend it and another account signing in always does.
    public var registered: String? {
        storage.string(forKey: Self.key)
    }

    /// The token the server knows for this account, if it was told.
    public func token(for accountId: Id) -> String? {
        guard let registered, registered.hasPrefix("\(accountId):") else { return nil }
        return String(registered.dropFirst(accountId.count + 1))
    }

    /// The raw token from `didRegisterForRemoteNotificationsWithDeviceToken`, sent as hex.
    public func save(deviceToken: Data, accountId: Id) async throws {
        try await save(token: deviceToken.map { String(format: "%02x", $0) }.joined(), accountId: accountId)
    }

    public func save(token: String, accountId: Id) async throws {
        let registration = "\(accountId):\(token)"
        guard registered != registration else { return }
        try await api.send(.put, "/v1/me/push-token", body: ["token": token, "platform": "ios"])
        storage.set(registration, forKey: Self.key)
    }

    /// Signing out must stop this device receiving the account's notifications.
    /// Best effort: the local record goes even when the server cannot be told.
    public func forget() async {
        guard let token = registered?.split(separator: ":", maxSplits: 1).last.map(String.init) else { return }
        forgetLocally()
        try? await api.send(.delete, "/v1/me/push-token", body: ["token": token])
    }

    /// For a session that is already over, when the server can no longer be told.
    public func forgetLocally() {
        storage.set(nil as String?, forKey: Self.key)
    }
}
