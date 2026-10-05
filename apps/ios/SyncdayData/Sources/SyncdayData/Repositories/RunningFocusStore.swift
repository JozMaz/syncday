import SyncdayCore
import Foundation

/// Keeps the focus session in progress across launches. Pass the App Group
/// store so the widget extension and notifications read the same session.
public struct RunningFocusStore: Sendable {
    static let key = "focus.session"
    private let storage: any KeyValueStore

    public init(_ storage: any KeyValueStore) {
        self.storage = storage
    }

    public func read() -> RunningFocus? {
        storage.data(forKey: Self.key).flatMap { try? JSONDecoder().decode(RunningFocus.self, from: $0) }
    }

    public func write(_ focus: RunningFocus?) {
        storage.set(focus.flatMap { try? JSONEncoder().encode($0) }, forKey: Self.key)
    }
}
