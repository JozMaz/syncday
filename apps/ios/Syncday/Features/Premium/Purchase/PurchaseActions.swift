import SyncdayData
import Observation
import SwiftUI

/// Buying and restoring both end by reading the account back, and report a
/// failure the same way wherever they were started.
@Observable
final class PurchaseActions {
    private(set) var isBusy = false
    var failure: String?

    /// True once the plan is bought; false if it failed or the person backed out.
    func buy(_ offer: PlanOffer, store: PurchaseStore, session: Session) async -> Bool {
        await run(session) { try await store.purchase(offer) }
    }

    /// True when the restore found Pro.
    func restore(store: PurchaseStore, session: Session) async -> Bool {
        await run(session) {
            guard try await store.restore() else {
                throw RestoreError()
            }
            return true
        }
    }

    private func run(_ session: Session, _ action: () async throws -> Bool) async -> Bool {
        isBusy = true
        defer { isBusy = false }
        do {
            guard try await action() else { return false }
            await session.refresh()
            return true
        } catch is RestoreError {
            failure = String(localized: "No previous purchase was found for this Apple Account.")
        } catch {
            failure = error.localizedDescription
        }
        return false
    }
}

private struct RestoreError: Error {}

extension View {
    /// Says why a purchase or restore did not go through.
    func purchaseFailureAlert(_ actions: PurchaseActions) -> some View {
        alert(
            "Purchase failed",
            isPresented: Binding { actions.failure != nil } set: { if !$0 { actions.failure = nil } },
            presenting: actions.failure
        ) { _ in
            Button("OK", role: .cancel) {}
        } message: { message in
            Text(message)
        }
    }
}
