import SwiftUI
import UIKit

/// Hands the theme's accent to the window itself, so what UIKit draws on its
/// own (alert and confirmation buttons, the photo picker, the share sheet)
/// takes the accent instead of system blue, which `.tint` alone does not reach.
struct WindowTint: UIViewRepresentable {
    let color: Color

    func makeUIView(context: Context) -> TintingView {
        TintingView()
    }

    func updateUIView(_ view: TintingView, context: Context) {
        view.color = UIColor(color)
    }

    final class TintingView: UIView {
        var color: UIColor? {
            didSet { apply() }
        }

        override func didMoveToWindow() {
            super.didMoveToWindow()
            apply()
        }

        private func apply() {
            if let color { window?.tintColor = color }
        }
    }
}
