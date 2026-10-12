import SyncdayCore
import SyncdayUI
import SwiftUI
import UIKit

/// The system's formatting panel, the one Notes uses, offering only what a
/// note can keep, with every change applied through the text view.
final class RichTextFormatter: NSObject, UITextFormattingViewController.Delegate {
    private weak var textView: RichTextView?
    /// Whether to bring the keyboard back once the panel closes.
    private var wasEditing = false

    init(textView: RichTextView) {
        self.textView = textView
    }

    func present() {
        guard let textView, let styler = textView.styler, let presenter = textView.window?.rootViewController?.topmost
        else { return }
        let panel = UITextFormattingViewController(configuration: Self.configuration(styler))
        panel.delegate = self
        panel.formattingDescriptor = descriptor(textView)
        if let sheet = panel.sheetPresentationController {
            sheet.detents = [.medium()]
            sheet.largestUndimmedDetentIdentifier = .medium
            sheet.prefersGrabberVisible = true
        }
        // The panel takes the keyboard's place, as in Notes; the selection stays.
        wasEditing = textView.isFirstResponder
        textView.resignFirstResponder()
        presenter.present(panel, animated: true)
    }

    func textFormattingDidFinish(_ viewController: UITextFormattingViewController) {
        if wasEditing { textView?.becomeFirstResponder() }
    }

    private static func configuration(_ styler: RichTextStyler) -> UITextFormattingViewController.Configuration {
        let configuration = UITextFormattingViewController.Configuration(groups: [
            .group([.component(.formattingStyles, .automatic)]),
            .group([.component(.fontAttributes, .automatic), .component(.textColor, .automatic)]),
            .group([.component(.listStyles, .automatic), .component(.textIndentation, .automatic)]),
            .group([.component(.highlight, .automatic)]),
        ])
        configuration.formattingStyles = RichBlock.Style.allCases.map { style in
            UITextFormattingViewController.FormattingStyle(
                styleKey: style.rawValue, title: style.title, attributes: [.font: styler.font(style)]
            )
        }
        return configuration
    }

    private func descriptor(_ textView: RichTextView) -> UITextFormattingViewController.FormattingDescriptor {
        var descriptor = textView.selectedRange.length > 0
            ? UITextFormattingViewController.FormattingDescriptor(string: textView.textStorage, range: textView.selectedRange)
            : UITextFormattingViewController.FormattingDescriptor(attributes: textView.typingAttributes)
        let paragraph = textView.paragraphFormat
        let inline = textView.inlineFormat
        descriptor.formattingStyleKey = paragraph.style.rawValue
        descriptor.textLists = paragraph.list.map { [$0.panelList] } ?? []
        descriptor.highlights = inline.highlight.map { [$0.panelHighlight] } ?? []
        descriptor.underlinePresent = inline.underline
        descriptor.strikethroughPresent = inline.strikethrough
        return descriptor
    }

    func textFormattingViewController(
        _ viewController: UITextFormattingViewController, didChangeValue changeValue: UITextFormattingViewController.ChangeValue
    ) {
        guard let textView else { return }
        switch changeValue {
        case .formattingStyle(let key):
            if let style = RichBlock.Style(rawValue: key) { textView.updateParagraphs { $0.style = style } }
        case .bold(let on): textView.updateInline { $0.bold = on }
        case .italic(let on): textView.updateInline { $0.italic = on }
        case .underline(let on): textView.updateInline { $0.underline = on }
        case .strikethrough(let on): textView.updateInline { $0.strikethrough = on }
        case .textColor(let color): textView.updateInline { $0.color = ColorKey.nearest(to: color) }
        case .highlight(let highlight): textView.updateInline { $0.highlight = highlight.flatMap(RichRun.Highlight.init) }
        case .textList(let list):
            let kind = list.flatMap(RichBlock.List.init)
            textView.updateParagraphs { format in
                format.list = kind
                if kind != nil { format.style = .body }
            }
        case .increaseIndentation: textView.indent(by: 1)
        case .decreaseIndentation: textView.indent(by: -1)
        default: break
        }
        viewController.formattingDescriptor = descriptor(textView)
    }
}

extension RichBlock.Style {
    var title: LocalizedStringResource {
        switch self {
        case .title: "Title"
        case .heading: "Heading"
        case .subheading: "Subheading"
        case .body: "Body"
        case .code: "Monostyled"
        }
    }
}

private extension RichBlock.List {
    var panelList: UITextFormattingViewController.TextList {
        switch self {
        case .bullet: .disc
        case .dash: .hyphen
        case .number: .decimal
        }
    }

    init?(_ list: UITextFormattingViewController.TextList) {
        switch list {
        case .disc: self = .bullet
        case .hyphen: self = .dash
        case .decimal: self = .number
        default: return nil
        }
    }
}

private extension RichRun.Highlight {
    var panelHighlight: UITextFormattingViewController.Highlight {
        switch self {
        case .purple: .purple
        case .pink: .pink
        case .orange: .orange
        case .mint: .mint
        case .blue: .blue
        }
    }

    init?(_ highlight: UITextFormattingViewController.Highlight) {
        guard let match = Self.allCases.first(where: { $0.panelHighlight == highlight }) else { return nil }
        self = match
    }
}

extension ColorKey {
    /// The palette colour closest to one picked freely; greys, black and white
    /// mean the ordinary text colour, which follows light and dark.
    static func nearest(to color: UIColor) -> ColorKey? {
        var (hue, saturation, brightness, alpha): (CGFloat, CGFloat, CGFloat, CGFloat) = (0, 0, 0, 0)
        guard color.getHue(&hue, saturation: &saturation, brightness: &brightness, alpha: &alpha),
              saturation > 0.15, brightness > 0.15
        else { return nil }
        let candidates = ColorKey.allCases.filter { ![.slate, .graphite, .sand].contains($0) }
        return candidates.min { color.distance(to: $0) < color.distance(to: $1) }
    }
}

private extension UIColor {
    func distance(to key: ColorKey) -> CGFloat {
        let other = UIColor(Color(key.ramp(.light).base))
        var (r1, g1, b1, a1, r2, g2, b2, a2): (CGFloat, CGFloat, CGFloat, CGFloat, CGFloat, CGFloat, CGFloat, CGFloat) =
            (0, 0, 0, 0, 0, 0, 0, 0)
        getRed(&r1, green: &g1, blue: &b1, alpha: &a1)
        other.getRed(&r2, green: &g2, blue: &b2, alpha: &a2)
        return pow(r1 - r2, 2) + pow(g1 - g2, 2) + pow(b1 - b2, 2)
    }
}

extension UIViewController {
    var topmost: UIViewController {
        presentedViewController?.topmost ?? self
    }
}
