import SyncdayCore
import UIKit

/// Above the keyboard: the formatting panel, the two lists people reach for
/// most, indenting, and a way to put the keyboard away. It floats a little
/// above the keyboard, as the system's own bars do, rather than sitting on it.
final class RichTextKeyboardBar: UIView {
    private static let gap: CGFloat = 10
    private static let barHeight: CGFloat = 44

    init(textView: RichTextView, formatter: RichTextFormatter) {
        super.init(frame: CGRect(x: 0, y: 0, width: 320, height: Self.barHeight + Self.gap))
        backgroundColor = .clear
        autoresizingMask = .flexibleWidth

        let toolbar = UIToolbar()
        toolbar.setBackgroundImage(UIImage(), forToolbarPosition: .any, barMetrics: .default)
        toolbar.setShadowImage(UIImage(), forToolbarPosition: .any)
        toolbar.translatesAutoresizingMaskIntoConstraints = false
        addSubview(toolbar)
        NSLayoutConstraint.activate([
            toolbar.leadingAnchor.constraint(equalTo: leadingAnchor),
            toolbar.trailingAnchor.constraint(equalTo: trailingAnchor),
            toolbar.topAnchor.constraint(equalTo: topAnchor),
            toolbar.heightAnchor.constraint(equalToConstant: Self.barHeight),
        ])

        weak var textView = textView
        func item(_ symbol: String, _ label: String, _ action: @escaping () -> Void) -> UIBarButtonItem {
            let item = UIBarButtonItem(image: UIImage(systemName: symbol), primaryAction: UIAction { _ in action() })
            item.accessibilityLabel = label
            return item
        }
        toolbar.items = [
            item("textformat", String(localized: "Format")) { formatter.present() },
            item("list.bullet", String(localized: "Bulleted list")) { textView?.toggleList(.bullet) },
            item("list.number", String(localized: "Numbered list")) { textView?.toggleList(.number) },
            item("decrease.indent", String(localized: "Decrease indent")) { textView?.indent(by: -1) },
            item("increase.indent", String(localized: "Increase indent")) { textView?.indent(by: 1) },
            .flexibleSpace(),
            item("keyboard.chevron.compact.down", String(localized: "Hide keyboard")) { _ = textView?.resignFirstResponder() },
        ]
    }

    override var intrinsicContentSize: CGSize {
        CGSize(width: UIView.noIntrinsicMetric, height: Self.barHeight + Self.gap)
    }

    @available(*, unavailable)
    required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }
}
