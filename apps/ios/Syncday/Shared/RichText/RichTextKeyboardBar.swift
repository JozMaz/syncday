import SyncdayCore
import UIKit

/// Above the keyboard: the formatting panel, the two lists people reach for
/// most, indenting, and a way to put the keyboard away.
final class RichTextKeyboardBar: UIToolbar {
    init(textView: RichTextView, formatter: RichTextFormatter) {
        super.init(frame: CGRect(x: 0, y: 0, width: 320, height: 44))
        weak var textView = textView
        func item(_ symbol: String, _ label: String, _ action: @escaping () -> Void) -> UIBarButtonItem {
            let item = UIBarButtonItem(image: UIImage(systemName: symbol), primaryAction: UIAction { _ in action() })
            item.accessibilityLabel = label
            return item
        }
        items = [
            item("textformat", String(localized: "Format")) { formatter.present() },
            item("list.bullet", String(localized: "Bulleted list")) { textView?.toggleList(.bullet) },
            item("list.number", String(localized: "Numbered list")) { textView?.toggleList(.number) },
            item("decrease.indent", String(localized: "Decrease indent")) { textView?.indent(by: -1) },
            item("increase.indent", String(localized: "Increase indent")) { textView?.indent(by: 1) },
            .flexibleSpace(),
            item("keyboard.chevron.compact.down", String(localized: "Hide keyboard")) { _ = textView?.resignFirstResponder() },
        ]
        sizeToFit()
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }
}
