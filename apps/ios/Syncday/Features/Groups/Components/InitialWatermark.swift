import SwiftUI

/// A group's first letter, oversized and faint behind its name.
struct InitialWatermark: View {
    let name: String
    let size: CGFloat
    let color: Color

    var body: some View {
        Text(initial)
            .font(.system(size: size, weight: .heavy))
            .foregroundStyle(color)
            .offset(y: -size * 0.3)
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }

    private var initial: String {
        name.trimmingCharacters(in: .whitespacesAndNewlines).first.map { String($0).uppercased() } ?? "·"
    }
}
