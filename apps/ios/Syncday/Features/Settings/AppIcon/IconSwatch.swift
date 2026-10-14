import SyncdayUI
import SwiftUI

/// One colour to choose for the icon; "same as background" shows the
/// background's colour with a ring of the D's white inside.
struct IconSwatch: View {
    @Environment(\.theme) private var theme
    let color: Color
    let name: LocalizedStringKey
    let selected: Bool
    var matches = false
    let choose: () -> Void

    var body: some View {
        Button(action: choose) {
            Circle()
                .fill(color)
                .frame(width: 40, height: 40)
                .overlay {
                    if matches {
                        Image(systemName: "equal").font(.system(size: 15, weight: .bold)).foregroundStyle(.white)
                    }
                }
                .padding(3)
                .overlay { if selected { Circle().strokeBorder(theme.text, lineWidth: 3) } }
        }
        .buttonStyle(.plain)
        .accessibilityLabel(Text(name))
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}
