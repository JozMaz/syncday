import SyncdayUI
import SwiftUI

/// Rows grouped on one rounded surface with hairlines between them, like an
/// inset grouped list inside a scrolling step.
struct OnboardingCard<Content: View>: View {
    @Environment(\.theme) private var theme
    @ViewBuilder var content: Content

    var body: some View {
        VStack(spacing: 0) {
            Group(subviews: content) { rows in
                ForEach(Array(rows.enumerated()), id: \.element.id) { index, row in
                    if index > 0 {
                        Rectangle().fill(theme.separator).frame(height: 0.5).padding(.leading, Spacing.lg)
                    }
                    row
                        .textVariant(.body)
                        .foregroundStyle(theme.text)
                        .padding(.horizontal, Spacing.lg)
                        .padding(.vertical, Spacing.sm)
                        .frame(minHeight: 48)
                }
            }
        }
        .background(theme.surface, in: .rect(cornerRadius: Radius.lg))
    }
}
