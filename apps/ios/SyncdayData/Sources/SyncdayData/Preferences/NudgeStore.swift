import SyncdayCore
import Foundation

/// The morning nudge as the server last described it, and whether this phone
/// wants it at all. Until the server has answered once, there is none.
public struct NudgeStore: Sendable {
    static let configKey = "nudge.config"
    static let offKey = "nudge.off"
    private let storage: any KeyValueStore

    public init(_ storage: any KeyValueStore) {
        self.storage = storage
    }

    /// What to plan from: nothing when it is turned off here or not known yet.
    public func active() -> EmptyDayNudge? {
        isOn ? config() : nil
    }

    public func config() -> EmptyDayNudge? {
        storage.data(forKey: Self.configKey).flatMap { try? JSONDecoder().decode(EmptyDayNudge.self, from: $0) }
    }

    public func write(_ config: EmptyDayNudge) {
        storage.set(try? JSONEncoder().encode(config), forKey: Self.configKey)
    }

    /// On unless turned off, as every other reminder the app plans.
    public var isOn: Bool {
        storage.string(forKey: Self.offKey) == nil
    }

    public func setOn(_ on: Bool) {
        storage.set(on ? nil : "1", forKey: Self.offKey)
    }
}
