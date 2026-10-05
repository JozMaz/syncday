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

    /// The token the server was last told about, so a launch doesn't resend it.
    public var registered: String? {
        storage.string(forKey: Self.key)
    }

    /// The raw token from `didRegisterForRemoteNotificationsWithDeviceToken`, sent as hex.
    public func save(deviceToken: Data) async throws {
        try await save(token: deviceToken.map { String(format: "%02x", $0) }.joined())
    }

    public func save(token: String) async throws {
        guard registered != token else { return }
        try await api.send(.put, "/v1/me/push-token", body: ["token": token, "platform": "ios"])
        storage.set(token, forKey: Self.key)
    }

    /// Signing out must stop this device receiving the account's notifications.
    /// Best effort: the local record goes even when the server cannot be told.
    public func forget() async {
        guard let token = registered else { return }
        storage.set(nil as String?, forKey: Self.key)
        try? await api.send(.delete, "/v1/me/push-token", body: ["token": token])
    }
}
