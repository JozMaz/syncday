import Foundation

public enum APIError: Error, Equatable, Sendable {
    /// The server answered with a refusal. `message` is the server's own text for
    /// 4xx; for 5xx it is nil, since a crash says nothing useful to the person.
    case http(status: Int, message: String?, code: String?, fields: [String: String])
    /// The request never got an answer.
    case offline
    /// No session, or the session was revoked and refreshing it was refused.
    case signedOut

    public var status: Int? {
        if case .http(let status, _, _, _) = self { status } else { nil }
    }

    /// 402 limits open the paywall rather than an alert.
    public var limitCode: String? {
        guard case .http(402, _, let code?, _) = self,
              ["group_limit", "member_limit", "pro_required"].contains(code) else { return nil }
        return code
    }
}

struct ErrorBody: Decodable {
    let error: String?
    let code: String?
    let fields: [String: String]?
}
