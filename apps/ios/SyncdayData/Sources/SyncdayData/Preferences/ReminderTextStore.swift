import SyncdayCore
import Foundation

/// The wording of event reminders as the server last described it. Until it
/// has answered once, the app uses its own words.
public struct ReminderTextStore: Sendable {
    static let key = "reminders.texts"
    private let storage: any KeyValueStore

    public init(_ storage: any KeyValueStore) {
        self.storage = storage
    }

    public func read() -> ReminderTemplates? {
        storage.data(forKey: Self.key).flatMap { try? JSONDecoder().decode(ReminderTemplates.self, from: $0) }
    }

    public func write(_ templates: ReminderTemplates?) {
        storage.set(templates.flatMap { try? JSONEncoder().encode($0) }, forKey: Self.key)
    }

    /// In the app's language; the app's own words where nothing was set.
    public func wording(for language: String) -> ReminderWording {
        read()?.wording(for: language) ?? .builtIn
    }
}
