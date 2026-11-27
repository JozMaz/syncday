import StoreKit

/// Where this copy of the app came from. A purchase made in Apple's sandbox was
/// never paid for, so only TestFlight and development builds may count one.
enum StoreEnvironment {
    /// False from the App Store, and whenever StoreKit cannot say.
    static func acceptsSandbox() async -> Bool {
        #if DEBUG
        return true
        #else
        guard case .verified(let transaction)? = try? await AppTransaction.shared else { return false }
        return transaction.environment != .production
        #endif
    }
}
