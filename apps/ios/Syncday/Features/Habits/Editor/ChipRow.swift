import SyncdayUI
import SwiftUI

/// Chips scrolling sideways, starting in line with the section's header. In a
/// bare Form row they sit on the page instead of being cut off by a card's corners.
struct ChipRow<Content: View>: View {
    @ViewBuilder var content: Content

    var body: some View {
        ScrollView(.horizontal) {
            HStack(spacing: Spacing.sm) { content }
                .padding(.vertical, Spacing.xs)
        }
        .scrollIndicators(.hidden)
        .contentMargins(.horizontal, Spacing.lg, for: .scrollContent)
        .mask { fade }
    }

    /// Chips running past either end melt away instead of stopping at a hard edge.
    private var fade: some View {
        HStack(spacing: 0) {
            LinearGradient(colors: [.clear, .black], startPoint: .leading, endPoint: .trailing).frame(width: Spacing.lg)
            Color.black
            LinearGradient(colors: [.black, .clear], startPoint: .leading, endPoint: .trailing).frame(width: Spacing.lg)
        }
    }
}
