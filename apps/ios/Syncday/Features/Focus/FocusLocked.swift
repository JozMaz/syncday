import SyncdayCore
import SyncdayUI
import SwiftUI

/// Focus on the free plan: what it is, and the way to Pro.
struct FocusLocked: View {
    @Environment(Router.self) private var router
    let meta: FocusMeta

    var body: some View {
        ScrollView {
            VStack(spacing: Spacing.xl) {
                FocusHeader(meta: meta)
                ProBadge()
                FilledButton("Upgrade to Pro") { router.present(.paywall(.focus)) }
            }
            .padding(.horizontal, Spacing.gutter)
            .padding(.vertical, Spacing.xl)
        }
    }
}
