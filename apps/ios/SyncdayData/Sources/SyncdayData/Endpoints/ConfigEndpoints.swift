import SyncdayCore
import Foundation

/// `GET /v1/config`: what the admin set for every app, such as the morning
/// nudge on a day with nothing planned.
public struct ConfigEndpoints: Sendable {
    private let api: APIClient

    public init(api: APIClient) {
        self.api = api
    }

    public func emptyDayNudge() async throws -> EmptyDayNudge {
        try await api.send(.get, "/v1/config", as: AppConfig.self).emptyDayNudge
    }

    private struct AppConfig: Decodable {
        let emptyDayNudge: EmptyDayNudge
    }
}
