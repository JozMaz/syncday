import SyncdayCore
import Foundation

/// What the admin set for every app: the morning nudge on a day with nothing
/// planned, and the wording of event reminders.
public struct AppConfig: Decodable, Equatable, Sendable {
    public let emptyDayNudge: EmptyDayNudge
    /// Missing from a server older than the feature.
    public let eventReminder: ReminderTemplates?
}

/// `GET /v1/config`.
public struct ConfigEndpoints: Sendable {
    private let api: APIClient

    public init(api: APIClient) {
        self.api = api
    }

    public func load() async throws -> AppConfig {
        try await api.send(.get, "/v1/config", as: AppConfig.self)
    }
}
