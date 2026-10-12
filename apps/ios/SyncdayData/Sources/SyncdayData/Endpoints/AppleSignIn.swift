import Foundation

/// What Sign in with Apple hands back, with the nonce the request was made with.
public struct AppleSignIn: Sendable {
    public var identityToken: String
    /// The raw nonce; Apple was given its hash.
    public var nonce: String
    public var authorizationCode: String?
    /// Apple's stable id for the person, kept to notice when they stop using it here.
    public var user: String
    public var firstName: String?
    public var lastName: String?

    public init(
        identityToken: String, nonce: String, authorizationCode: String?, user: String,
        firstName: String? = nil, lastName: String? = nil
    ) {
        self.identityToken = identityToken
        self.nonce = nonce
        self.authorizationCode = authorizationCode
        self.user = user
        self.firstName = firstName
        self.lastName = lastName
    }
}

/// The Apple ID behind the session, so a launch can ask Apple whether it was
/// revoked while the app was closed.
public struct AppleUserStore: Sendable {
    static let key = "auth.appleUser"
    private let storage: any KeyValueStore

    public init(_ storage: any KeyValueStore) {
        self.storage = storage
    }

    public func read() -> String? {
        storage.string(forKey: Self.key)
    }

    public func write(_ user: String) {
        storage.set(user, forKey: Self.key)
    }

    public func clear() {
        storage.set(nil as String?, forKey: Self.key)
    }
}
