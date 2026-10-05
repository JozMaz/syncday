import SyncdayUI
import SwiftUI

/// Leaves the suggestions for a blank event at the same time.
struct SomethingElseRow: View {
    @Environment(\.theme) private var theme
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            HStack {
                Text("Something else…").textVariant(.body).foregroundStyle(theme.text)
                Spacer()
                Image(systemName: "chevron.right")
                    .font(.footnote.weight(.semibold))
                    .foregroundStyle(theme.textTertiary)
            }
            .padding(.horizontal, Spacing.lg)
            .padding(.vertical, Spacing.md)
            .background(theme.surface, in: .rect(cornerRadius: Radius.md))
            .contentShape(.rect)
        }
        .buttonStyle(.pressable(feedback: .selection))
        .padding(.top, Spacing.sm)
    }
}
