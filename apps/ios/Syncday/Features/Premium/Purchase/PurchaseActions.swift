import Observation
import SwiftUI

/// Buying and restoring, with what to tell the person when either does not end
/// in Pro. The account follows on its own: `Entitlements` asks the server to
/// catch up as soon as the store reports the new plan.
@Observable
final class PurchaseActions {
    private(set) var isBusy = false
    var notice: PurchaseNotice?

    /// True once the plan is bought.
    func buy(_ offer: PlanOffer, store: PurchaseStore) async -> Bool {
        await run(failure: .purchaseFailed) {
            switch try await store.purchase(offer) {
            case .purchased:
                return true
            case .cancelled:
                return false
            case .pending:
                notice = .pending
                return false
            }
        }
    }

    /// True when the restore found Pro.
    func restore(store: PurchaseStore) async -> Bool {
        await run(failure: .restoreFailed) {
            guard try await store.restore() else {
                notice = .nothingToRestore
                return false
            }
            return true
        }
    }

    private func run(failure: PurchaseNotice.Kind, _ action: () async throws -> Bool) async -> Bool {
        isBusy = true
        defer { isBusy = false }
        do {
            return try await action()
        } catch {
            notice = PurchaseNotice(kind: failure, message: error.localizedDescription)
            return false
        }
    }
}
