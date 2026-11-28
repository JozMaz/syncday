import SwiftUI

/// The app icon in the chosen colours, lifted off the page like a Home Screen icon.
struct AppIconPreview: View {
    let choice: AppIconChoice
    var size: CGFloat = 120

    var body: some View {
        SyncdayMark(choice: choice, size: size)
            .shadow(color: .black.opacity(0.18), radius: size * 0.08, y: size * 0.04)
    }
}
