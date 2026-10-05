import SyncdayCore

/// Stable per install: the server ties refresh-token families to it.
public struct DeviceIdentity: Sendable {
    static let key = "auth.device"
    private let storage: any KeyValueStore

    public init(_ storage: any KeyValueStore) {
        self.storage = storage
    }

    public func id() -> String {
        if let existing = storage.string(forKey: Self.key) { return existing }
        let created = newId()
        storage.set(created, forKey: Self.key)
        return created
    }
}
