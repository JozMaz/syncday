import SyncdayData
import StoreKit
import SwiftUI

/// Offer codes are the App Store's own, so they are entered in Apple's sheet; a
/// code field of the app's would break App Review guideline 3.1.1.
struct RedeemCodeButton: View {
    @Environment(Entitlements.self) private var entitlements
    @Environment(Session.self) private var session
    @State private var isPresented = false
    /// A plain Settings row rather than a line of accent text.
    var asRow = false

    var body: some View {
        Group {
            if asRow {
                ActionRow("Redeem a code", showsChevron: false) { isPresented = true }
            } else {
                TextLink("Redeem a code") { isPresented = true }
            }
        }
        .offerCodeRedemption(isPresented: $isPresented) { _ in
            Task {
                await entitlements.store.refresh()
                await session.refresh()
            }
        }
    }
}
