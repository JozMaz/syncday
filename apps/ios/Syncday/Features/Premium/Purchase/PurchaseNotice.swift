import SwiftUI

/// What a purchase or restore that did not end in Pro tells the person.
struct PurchaseNotice: Equatable {
    enum Kind {
        case purchaseFailed, restoreFailed, nothingToRestore, pending
    }

    let kind: Kind
    let message: String

    static let pending = PurchaseNotice(
        kind: .pending,
        message: String(localized: "The purchase is waiting for approval, for example from a parent through Ask to Buy. Pro turns on as soon as it's approved.")
    )

    static let nothingToRestore = PurchaseNotice(
        kind: .nothingToRestore,
        message: String(localized: "No previous purchase was found for this Apple Account.")
    )

    var title: LocalizedStringKey {
        switch kind {
        case .purchaseFailed: "Purchase failed"
        case .restoreFailed: "Restore failed"
        case .nothingToRestore: "Nothing to restore"
        case .pending: "Waiting for approval"
        }
    }
}

extension View {
    /// Says why a purchase or restore did not end in Pro.
    func purchaseNoticeAlert(_ actions: PurchaseActions) -> some View {
        alert(
            actions.notice?.title ?? "",
            isPresented: Binding { actions.notice != nil } set: { if !$0 { actions.notice = nil } },
            presenting: actions.notice
        ) { _ in
            Button("OK", role: .cancel) {}
        } message: { notice in
            Text(notice.message)
        }
    }
}
