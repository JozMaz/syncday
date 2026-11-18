import SyncdayCore
import Foundation

/// `PATCH /v1/me`. Names can be cleared; colour and account type can only be
/// replaced, and `onboarded` can only ever be switched on.
public struct ProfilePatch: Encodable, Sendable, Equatable {
    public var firstName: FieldUpdate<String>
    public var lastName: FieldUpdate<String>
    public var color: ColorKey?
    public var accountType: AccountType?
    /// Sent by the profile step to record that it has been through.
    public var onboarded: Bool

    public init(
        firstName: FieldUpdate<String> = .unchanged, lastName: FieldUpdate<String> = .unchanged,
        color: ColorKey? = nil, accountType: AccountType? = nil, onboarded: Bool = false
    ) {
        self.firstName = firstName
        self.lastName = lastName
        self.color = color
        self.accountType = accountType
        self.onboarded = onboarded
    }

    private enum CodingKeys: String, CodingKey {
        case firstName, lastName, color, accountType, onboarded
    }

    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(firstName, forKey: .firstName)
        try container.encode(lastName, forKey: .lastName)
        try container.encodeIfPresent(color, forKey: .color)
        try container.encodeIfPresent(accountType, forKey: .accountType)
        if onboarded { try container.encode(true, forKey: .onboarded) }
    }
}

public struct AccountEndpoints: Sendable {
    private let api: APIClient

    public init(api: APIClient) {
        self.api = api
    }

    public func me() async throws -> Account {
        try await api.send(.get, "/v1/me")
    }

    /// The server reads the plan from RevenueCat now, instead of waiting for
    /// the store's webhook, and answers with the account carrying it.
    public func syncPlan() async throws -> Account {
        try await api.send(.post, "/v1/me/plan/sync")
    }

    public func updateProfile(_ patch: ProfilePatch) async throws -> Account {
        try await api.send(.patch, "/v1/me", body: patch)
    }

    /// Sends the image inside a JSON body as base64, the shape the server parses.
    public func uploadAvatar(_ image: Data, mimeType: String) async throws -> Account {
        try await api.send(.put, "/v1/me/avatar", body: AvatarBody(data: image.base64EncodedString(), mimeType: mimeType))
    }

    /// Asks for the confirmation message again. Needs to be signed in.
    @discardableResult
    public func resendVerification() async throws -> Bool {
        try await api.send(.post, "/v1/auth/verify/send", as: SentResponse.self).sent
    }

    /// Confirms the signed-in account's own address from the emailed link; the
    /// server refuses a link sent to anyone else's.
    public func verifyEmail(token: String) async throws -> Account {
        try await api.send(.post, "/v1/auth/verify", body: ["token": token])
    }

    /// Sends a link to the new address; the account keeps its old one until the
    /// link is opened. False when no mail could go out.
    public func requestEmailChange(to email: String, proof: IdentityProof) async throws -> Bool {
        try await api.send(
            .post, "/v1/auth/email/change", body: EmailChangeBody(email: normaliseEmail(email), proof: proof),
            as: SentResponse.self
        ).sent
    }

    /// Moves the signed-in account to the address the emailed link was sent to.
    public func confirmEmailChange(token: String) async throws -> Account {
        try await api.send(.post, "/v1/auth/email/confirm", body: ["token": token])
    }

    /// Always succeeds, whether or not the address has an account behind it.
    public func forgotPassword(email: String) async throws {
        try await api.send(.post, "/v1/auth/password/forgot", body: ["email": normaliseEmail(email)], authenticated: false)
    }

    public func resetPassword(token: String, password: String) async throws {
        try await api.send(.post, "/v1/auth/password/reset", body: ["token": token, "password": password], authenticated: false)
    }
}

/// Avatars we host arrive as a path; a provider's own photo is already absolute.
public func avatarURL(_ url: String?, base: URL = APIClient.productionURL) -> URL? {
    guard let url, !url.isEmpty else { return nil }
    return url.hasPrefix("/") ? URL(string: base.absoluteString + url) : URL(string: url)
}

private struct AvatarBody: Encodable {
    let data: String
    let mimeType: String
}

private struct EmailChangeBody: Encodable {
    let email: String
    let proof: IdentityProof

    private enum CodingKeys: String, CodingKey { case email }

    func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(email, forKey: .email)
        try proof.encode(to: encoder)
    }
}

private struct SentResponse: Decodable {
    let sent: Bool
}
