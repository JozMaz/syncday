import Foundation

/// Set by onboarding when someone asks to see Pro before the app itself has
/// opened; the main screen shows the paywall once and clears it.
public struct PendingPaywall: Sendable {
    static let key = "onboarding.pendingPaywall"
    private let storage: any KeyValueStore

    public init(_ storage: any KeyValueStore) {
        self.storage = storage
    }

    public func request() {
        storage.set("1", forKey: Self.key)
    }

    /// True once per request.
    public func take() -> Bool {
        guard storage.data(forKey: Self.key) != nil else { return false }
        clear()
        return true
    }

    public func clear() {
        storage.set(nil as Data?, forKey: Self.key)
    }
}
