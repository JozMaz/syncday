import DayoCore
import SwiftUI

struct PaywallScreen: View {
    let feature: PremiumFeature?

    var body: some View {
        ContentUnavailableView("Coming soon", systemImage: "hammer")
    }
}
