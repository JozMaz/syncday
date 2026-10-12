import SyncdayData
import Foundation

extension Error {
    /// What to tell the person. The server's own refusal text is written for
    /// people; anything else gets a plain sentence instead of a code.
    var userMessage: String {
        guard let error = self as? APIError else { return String(localized: "Something went wrong. Try again.") }
        switch error {
        case .offline: return String(localized: "You're offline. Check your connection and try again.")
        case .signedOut: return String(localized: "Your session has ended. Sign in again.")
        case .http(let status, let message, _, _):
            if status >= 500 { return String(localized: "Our server had a problem. Try again in a moment.") }
            return message ?? String(localized: "Something went wrong. Try again.")
        }
    }

    /// The server turned down a password or Apple code asked for as proof.
    var isRefusedProof: Bool {
        [401, 403].contains((self as? APIError)?.status)
    }
}
