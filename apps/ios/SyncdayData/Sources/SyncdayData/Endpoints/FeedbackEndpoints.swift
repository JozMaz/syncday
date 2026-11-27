import Foundation

public enum FeedbackKind: String, Codable, CaseIterable, Sendable {
    case idea, problem, other
}

/// What the app says about itself with a message, so a problem can be placed.
public struct FeedbackContext: Encodable, Equatable, Sendable {
    public var appVersion: String
    public var osVersion: String
    public var device: String
    public var language: String

    public init(appVersion: String, osVersion: String, device: String, language: String) {
        self.appVersion = appVersion
        self.osVersion = osVersion
        self.device = device
        self.language = language
    }
}

/// `POST /v1/feedback`: an idea, a problem or anything else, written in Settings.
public struct FeedbackEndpoints: Sendable {
    private let api: APIClient

    public init(api: APIClient) {
        self.api = api
    }

    public func send(kind: FeedbackKind, message: String, context: FeedbackContext) async throws {
        try await api.send(.post, "/v1/feedback", body: Message(kind: kind, message: message, context: context))
    }

    private struct Message: Encodable {
        let kind: FeedbackKind
        let message: String
        let context: FeedbackContext
    }
}
