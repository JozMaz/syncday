import Foundation

public enum HTTPMethod: String, Sendable {
    case get = "GET", post = "POST", put = "PUT", patch = "PATCH", delete = "DELETE"
}

/// The one door to the Syncday API. Authenticated calls retry once after a token
/// refresh; parallel calls share a single refresh, so a refresh token (which the
/// server rotates on use, revoking the family on reuse) is never spent twice.
public actor APIClient {
    public static let productionURL = URL(string: "https://syncday-api.joz-maz-work.workers.dev")!

    private let baseURL: URL
    private let session: URLSession
    private let tokens: any TokenStore
    private let onSignedOut: @Sendable () -> Void
    private var refreshing: Task<String?, Never>?

    public init(
        baseURL: URL = productionURL, session: URLSession = .shared, tokens: any TokenStore,
        onSignedOut: @escaping @Sendable () -> Void = {}
    ) {
        self.baseURL = baseURL
        self.session = session
        self.tokens = tokens
        self.onSignedOut = onSignedOut
    }

    public nonisolated var hasSession: Bool { tokens.read() != nil }

    public func store(_ next: Tokens) {
        tokens.write(next)
    }

    public func forgetSession() {
        tokens.clear()
    }

    /// The refresh token, for logout.
    public func currentRefreshToken() -> String? {
        tokens.read()?.refreshToken
    }

    public func send<Response: Decodable>(
        _ method: HTTPMethod, _ path: String, query: [URLQueryItem] = [], body: (any Encodable)? = nil,
        authenticated: Bool = true, as type: Response.Type = Response.self
    ) async throws -> Response {
        let data = try await raw(method, path, query: query, body: body, authenticated: authenticated)
        return try JSONDecoder().decode(Response.self, from: data.isEmpty ? Data("null".utf8) : data)
    }

    public func send(
        _ method: HTTPMethod, _ path: String, query: [URLQueryItem] = [], body: (any Encodable)? = nil,
        authenticated: Bool = true
    ) async throws {
        _ = try await raw(method, path, query: query, body: body, authenticated: authenticated)
    }

    /// The raw body, for responses whose shape is only known table by table.
    public func sendData(_ method: HTTPMethod, _ path: String, query: [URLQueryItem] = [], json: Data? = nil) async throws -> Data {
        try await raw(method, path, query: query, payload: json, authenticated: true)
    }

    private func raw(
        _ method: HTTPMethod, _ path: String, query: [URLQueryItem], body: (any Encodable)?, authenticated: Bool
    ) async throws -> Data {
        try await raw(method, path, query: query, payload: try body.map { try JSONEncoder().encode($0) }, authenticated: authenticated)
    }

    private func raw(
        _ method: HTTPMethod, _ path: String, query: [URLQueryItem], payload: Data?, authenticated: Bool
    ) async throws -> Data {
        guard authenticated else {
            return try await perform(method, path, query, payload, token: nil)
        }
        guard let access = tokens.read()?.accessToken else { throw APIError.signedOut }
        do {
            return try await perform(method, path, query, payload, token: access)
        } catch APIError.http(status: 401, _, _, _) {
            let latest = tokens.read()?.accessToken
            let fresh = latest != nil && latest != access ? latest : await refreshAccessToken()
            guard let fresh else { throw APIError.signedOut }
            return try await perform(method, path, query, payload, token: fresh)
        }
    }

    private func refreshAccessToken() async -> String? {
        if let refreshing { return await refreshing.value }
        let task = Task { () -> String? in
            defer { refreshing = nil }
            guard let current = tokens.read() else { return nil }
            do {
                let data = try await perform(.post, "/v1/auth/refresh", [], try JSONEncoder().encode(["refreshToken": current.refreshToken]), token: nil)
                let next = try JSONDecoder().decode(Tokens.self, from: data)
                tokens.write(next)
                return next.accessToken
            } catch APIError.http(status: 401, _, _, _) {
                // Only a refusal ends the session; a failure to ask leaves it be.
                tokens.clear()
                onSignedOut()
                return nil
            } catch {
                return nil
            }
        }
        refreshing = task
        return await task.value
    }

    private func perform(_ method: HTTPMethod, _ path: String, _ query: [URLQueryItem], _ body: Data?, token: String?) async throws -> Data {
        var components = URLComponents(url: baseURL.appending(path: path), resolvingAgainstBaseURL: false)!
        if !query.isEmpty { components.queryItems = query }
        var request = URLRequest(url: components.url!)
        request.httpMethod = method.rawValue
        request.httpBody = body
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        if let token { request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization") }

        let data: Data
        let response: URLResponse
        do {
            (data, response) = try await session.data(for: request)
        } catch {
            throw APIError.offline
        }
        let status = (response as? HTTPURLResponse)?.statusCode ?? 0
        guard (200..<300).contains(status) else {
            let body = try? JSONDecoder().decode(ErrorBody.self, from: data)
            throw APIError.http(
                status: status, message: status >= 500 ? nil : body?.error, code: body?.code, fields: body?.fields ?? [:]
            )
        }
        return data
    }
}
