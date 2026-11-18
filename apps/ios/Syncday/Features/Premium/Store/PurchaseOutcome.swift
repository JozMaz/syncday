import Foundation

/// How a purchase on the App Store sheet ended.
enum PurchaseOutcome {
    case purchased
    case cancelled
    /// Waiting for someone else's approval, such as Ask to Buy.
    case pending
}

/// Why a purchase could not be finished, in words for the person buying.
enum PurchaseIssue: LocalizedError {
    /// The plan shown is no longer one the store can sell.
    case planUnavailable
    /// The App Store took the payment but RevenueCat has not granted Pro yet.
    case notConfirmed

    var errorDescription: String? {
        switch self {
        case .planUnavailable:
            String(localized: "This plan can't be bought right now. Close this screen and try again.")
        case .notConfirmed:
            String(localized: "The App Store took the payment, but Syncday hasn't received it yet. Wait a moment, then tap Restore purchases.")
        }
    }
}
