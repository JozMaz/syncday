import SwiftUI

/// Apple's own Apple Health icon from Apple Design Resources. Apple's rules:
/// never redrawn, recoloured or masked, never a button, always beside the name
/// Apple Health, with a tenth of its height kept clear around it.
struct AppleHealthIcon: View {
    var size: CGFloat = 29

    var body: some View {
        Image("AppleHealthIcon")
            .resizable()
            .interpolation(.high)
            .frame(width: size, height: size)
            .padding(size / 10)
            .accessibilityHidden(true)
    }
}
