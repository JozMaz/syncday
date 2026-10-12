import SyncdayCore
import SyncdayUI
import SwiftUI
import UIKit

/// A note with formatting, read from and written to the notes field. Read-only
/// when the person may only view it.
struct RichNoteEditor: UIViewRepresentable {
    @Environment(\.theme) private var theme
    @Binding var storage: String
    var editable = true
    var placeholder: String?
    var onEditingChanged: (Bool) -> Void = { _ in }

    func makeCoordinator() -> Coordinator { Coordinator(self) }

    func makeUIView(context: Context) -> RichTextView {
        let view = RichTextView()
        view.backgroundColor = .clear
        view.isScrollEnabled = false
        view.textContainerInset = .zero
        view.textContainer.lineFragmentPadding = 0
        view.autocorrectionType = .default
        view.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
        view.delegate = context.coordinator
        view.onFormattingChange = { [weak coordinator = context.coordinator] in coordinator?.emit() }
        view.registerForTraitChanges([UITraitPreferredContentSizeCategory.self]) { (view: RichTextView, _) in view.restyle() }
        context.coordinator.attach(view, theme: theme)
        return view
    }

    func updateUIView(_ view: RichTextView, context: Context) {
        let coordinator = context.coordinator
        coordinator.parent = self
        view.isEditable = editable
        view.placeholder = placeholder
        view.inputAccessoryView = editable ? coordinator.keyboardBar : nil
        coordinator.follow(theme)
        if storage != coordinator.emitted { coordinator.load(storage) }
    }

    func sizeThatFits(_ proposal: ProposedViewSize, uiView: RichTextView, context: Context) -> CGSize? {
        let width = proposal.width ?? uiView.bounds.width
        guard width > 0 else { return nil }
        let height = uiView.sizeThatFits(CGSize(width: width, height: .greatestFiniteMagnitude)).height
        return CGSize(width: width, height: max(height, UIFont.preferredFont(forTextStyle: .body).lineHeight))
    }

    final class Coordinator: NSObject, UITextViewDelegate {
        var parent: RichNoteEditor
        private(set) var emitted: String
        private weak var view: RichTextView?
        private var themeKey = ""
        private var lastGood = NSAttributedString()
        private var formatter: RichTextFormatter?
        private(set) var keyboardBar: UIView?

        init(_ parent: RichNoteEditor) {
            self.parent = parent
            emitted = parent.storage
        }

        func attach(_ view: RichTextView, theme: Theme) {
            self.view = view
            let formatter = RichTextFormatter(textView: view)
            self.formatter = formatter
            keyboardBar = RichTextKeyboardBar(textView: view, formatter: formatter)
            follow(theme)
            load(parent.storage)
        }

        func follow(_ theme: Theme) {
            let key = "\(theme.scheme)-\(theme.themeId)"
            guard key != themeKey else { return }
            themeKey = key
            view?.styler = RichTextStyler(theme: theme)
        }

        func load(_ storage: String) {
            guard let view else { return }
            emitted = storage
            view.attributedText = RichTextConverter.text(RichNote(storage: storage))
            view.restyle()
            lastGood = NSAttributedString(attributedString: view.textStorage)
            view.refreshPlaceholder()
        }

        /// Hands the note back, unless it has outgrown the field, in which case
        /// the last edit is taken back rather than the note being refused.
        func emit() {
            guard let view else { return }
            let next = RichTextConverter.note(view.textStorage).storage
            guard next.utf16.count <= TextLimit.notes else {
                let selection = view.selectedRange
                view.attributedText = lastGood
                view.restyle()
                view.selectedRange = NSRange(location: min(selection.location, lastGood.length), length: 0)
                UINotificationFeedbackGenerator().notificationOccurred(.warning)
                return
            }
            lastGood = NSAttributedString(attributedString: view.textStorage)
            view.refreshPlaceholder()
            guard next != emitted else { return }
            emitted = next
            parent.storage = next
        }

        func textViewDidChange(_ textView: UITextView) {
            view?.restyle()
            emit()
        }

        func textViewDidBeginEditing(_ textView: UITextView) {
            parent.onEditingChanged(true)
        }

        func textViewDidEndEditing(_ textView: UITextView) {
            parent.onEditingChanged(false)
        }
    }
}
