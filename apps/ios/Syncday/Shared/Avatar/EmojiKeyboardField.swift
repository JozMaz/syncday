import SwiftUI
import UIKit

/// An invisible text view that opens straight onto the emoji keyboard, where
/// Memoji stickers live too, and reports each pick.
struct EmojiKeyboardField: UIViewRepresentable {
    /// Bumped to bring the keyboard back after it was dismissed.
    let focusRequest: Int
    let onPick: (AvatarGlyph) -> Void

    func makeUIView(context: Context) -> EmojiTextView {
        let view = EmojiTextView()
        view.supportsAdaptiveImageGlyph = true
        view.delegate = context.coordinator
        view.backgroundColor = .clear
        view.textColor = .clear
        view.tintColor = .clear
        view.autocorrectionType = .no
        view.spellCheckingType = .no
        return view
    }

    func updateUIView(_ view: EmojiTextView, context: Context) {
        context.coordinator.onPick = onPick
        guard context.coordinator.focusRequest != focusRequest else { return }
        context.coordinator.focusRequest = focusRequest
        Task { view.becomeFirstResponder() }
    }

    func makeCoordinator() -> Coordinator { Coordinator(onPick: onPick) }

    final class Coordinator: NSObject, UITextViewDelegate {
        var onPick: (AvatarGlyph) -> Void
        var focusRequest = -1

        init(onPick: @escaping (AvatarGlyph) -> Void) {
            self.onPick = onPick
        }

        /// Only the latest pick matters, so the field empties after each one.
        func textViewDidChange(_ textView: UITextView) {
            guard textView.attributedText.length > 0 else { return }
            if let glyph = AvatarGlyph.picked(in: textView.attributedText) { onPick(glyph) }
            textView.attributedText = NSAttributedString()
        }
    }
}

final class EmojiTextView: UITextView {
    override var textInputMode: UITextInputMode? {
        UITextInputMode.activeInputModes.first { $0.primaryLanguage == "emoji" } ?? super.textInputMode
    }
}
