import SyncdayCore
import SyncdayUI
import SwiftUI

/// Shows its content on Pro; on the free plan a locked row that opens the
/// paywall, or whatever `fallback` says.
struct PremiumGate<Content: View, Fallback: View>: View {
    @Environment(Entitlements.self) private var entitlements
    let feature: PremiumFeature
    @ViewBuilder var content: Content
    @ViewBuilder var fallback: Fallback

    var body: some View {
        if entitlements.can(feature) { content } else { fallback }
    }
}

extension PremiumGate where Fallback == LockedRow {
    init(_ feature: PremiumFeature, label: LocalizedStringKey, @ViewBuilder content: () -> Content) {
        self.feature = feature
        self.content = content()
        fallback = LockedRow(feature: feature, label: label)
    }
}

/// A Form row naming a Pro feature, with a lock; tapping it opens the paywall.
struct LockedRow: View {
    @Environment(Router.self) private var router
    @Environment(\.theme) private var theme
    let feature: PremiumFeature
    let label: LocalizedStringKey

    var body: some View {
        Button { router.present(.paywall(feature)) } label: {
            HStack {
                Text(label).foregroundStyle(theme.text)
                Spacer()
                Image(systemName: "lock.fill").font(.footnote).foregroundStyle(theme.textTertiary)
                ProBadge()
                Image(systemName: "chevron.right").font(.footnote.weight(.semibold)).foregroundStyle(theme.textTertiary)
            }
        }
    }
}
