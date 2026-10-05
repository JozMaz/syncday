import SyncdayUI
import SwiftUI

struct FillPill: View {
    private static let height: CGFloat = 22

    @Environment(\.theme) private var theme
    @State private var taps = 0
    let fill: () -> Void

    var body: some View {
        Button {
            taps += 1
            fill()
        } label: {
            HStack(spacing: Spacing.xs) {
                Image(systemName: "sparkles").font(.system(size: 10, weight: .semibold)).symbolMotion(.pulse)
                Text("Fill").font(.system(size: 11, weight: .medium))
            }
            .foregroundStyle(theme.accentText)
            .padding(.horizontal, 9)
            .frame(height: Self.height)
            .background(theme.accentSoft, in: .capsule)
            .padding(Spacing.sm)
            .contentShape(.rect)
            .padding(-Spacing.sm)
        }
        .buttonStyle(.pressable)
        .sensoryFeedback(.selection, trigger: taps)
    }
}
