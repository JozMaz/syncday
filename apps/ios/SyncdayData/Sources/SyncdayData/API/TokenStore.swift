import Foundation
import Security

public struct Tokens: Codable, Equatable, Sendable {
    public let accessToken: String
    public let refreshToken: String

    public init(accessToken: String, refreshToken: String) {
        self.accessToken = accessToken
        self.refreshToken = refreshToken
    }
}

public protocol TokenStore: Sendable {
    func read() -> Tokens?
    func write(_ tokens: Tokens)
    func clear()
    /// False while the store cannot be read at all, such as before the first
    /// unlock after a restart, when a nil `read()` says nothing about the session.
    var canRead: Bool { get }
}

extension TokenStore {
    public var canRead: Bool { true }
}

/// Both tokens in one Keychain item, so they can never be half-written.
/// `AfterFirstUnlock` lets background refresh and sync run on a locked phone.
/// The tokens are also held in memory, and a write the Keychain refused is
/// tried again, so a rotated refresh token is never traded for the spent one.
public final class KeychainTokenStore: TokenStore, @unchecked Sendable {
    private let service: String
    private let account = "session"
    private let lock = NSLock()
    private var current: Tokens?
    private var isLoaded = false
    private var isSaved = true

    public init(service: String = "com.josh.Syncday.auth") {
        self.service = service
    }

    private var query: [String: Any] {
        [kSecClass as String: kSecClassGenericPassword, kSecAttrService as String: service, kSecAttrAccount as String: account]
    }

    public func read() -> Tokens? {
        lock.withLock {
            if !isLoaded {
                guard let loaded = load() else { return nil }
                current = loaded
                isLoaded = true
            } else if !isSaved {
                isSaved = save(current)
            }
            return current
        }
    }

    public func write(_ tokens: Tokens) {
        lock.withLock { remember(tokens) }
    }

    public func clear() {
        lock.withLock { remember(nil) }
    }

    public var canRead: Bool {
        lock.withLock { isLoaded || SecItemCopyMatching(query as CFDictionary, nil) != errSecInteractionNotAllowed }
    }

    private func remember(_ tokens: Tokens?) {
        current = tokens
        isLoaded = true
        isSaved = save(tokens)
    }

    /// Nil when the Keychain could not be asked; `.some(nil)` when it holds nothing.
    private func load() -> Tokens?? {
        var lookup = query
        lookup[kSecReturnData as String] = true
        lookup[kSecMatchLimit as String] = kSecMatchLimitOne
        var result: AnyObject?
        switch SecItemCopyMatching(lookup as CFDictionary, &result) {
        case errSecSuccess: return .some((result as? Data).flatMap { try? JSONDecoder().decode(Tokens.self, from: $0) })
        case errSecItemNotFound: return .some(nil)
        default: return nil
        }
    }

    private func save(_ tokens: Tokens?) -> Bool {
        guard let tokens else {
            let status = SecItemDelete(query as CFDictionary)
            return status == errSecSuccess || status == errSecItemNotFound
        }
        guard let data = try? JSONEncoder().encode(tokens) else { return false }
        let attributes: [String: Any] = [
            kSecValueData as String: data,
            kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly,
        ]
        let status = SecItemUpdate(query as CFDictionary, attributes as CFDictionary)
        guard status == errSecItemNotFound else { return status == errSecSuccess }
        return SecItemAdd(query.merging(attributes) { $1 } as CFDictionary, nil) == errSecSuccess
    }
}

/// For tests and previews.
public final class MemoryTokenStore: TokenStore, @unchecked Sendable {
    private let lock = NSLock()
    private var tokens: Tokens?

    public init(_ tokens: Tokens? = nil) {
        self.tokens = tokens
    }

    public func read() -> Tokens? { lock.withLock { tokens } }
    public func write(_ tokens: Tokens) { lock.withLock { self.tokens = tokens } }
    public func clear() { lock.withLock { tokens = nil } }
}
