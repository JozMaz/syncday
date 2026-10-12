import SyncdayCore
import SyncdayUI
import SwiftUI
import UIKit

/// The note's text view. Formatting goes through here, so the meaning kept in
/// the text and the way it is drawn never drift apart, and lists behave the
/// way they do in Notes: Return continues one, Return on an empty item or
/// Delete at the start of one ends it.
final class RichTextView: UITextView {
    var styler: RichTextStyler? {
        didSet { restyle() }
    }

    /// Formatting changed without the text changing, which the delegate does not hear about.
    var onFormattingChange: () -> Void = {}

    var placeholder: String? {
        didSet {
            placeholderLabel.text = placeholder
            refreshPlaceholder()
        }
    }

    private lazy var placeholderLabel: UILabel = {
        let label = UILabel()
        label.font = .preferredFont(forTextStyle: .body)
        label.adjustsFontForContentSizeCategory = true
        label.numberOfLines = 0
        label.isUserInteractionEnabled = false
        addSubview(label)
        return label
    }()

    func refreshPlaceholder() {
        placeholderLabel.isHidden = placeholder == nil || textStorage.length > 0
        placeholderLabel.textColor = styler.map { UIColor($0.theme.textTertiary) } ?? .placeholderText
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        let width = bounds.width - textContainerInset.left - textContainerInset.right
        let size = placeholderLabel.sizeThatFits(CGSize(width: width, height: .greatestFiniteMagnitude))
        placeholderLabel.frame = CGRect(origin: CGPoint(x: textContainerInset.left, y: textContainerInset.top), size: CGSize(width: width, height: size.height))
    }

    func restyle() {
        guard let styler, markedTextRange == nil else { return }
        let selection = selectedRange
        // Read first: putting the selection back makes the view pick typing
        // attributes from the text, which would undo a change made for the
        // next character only.
        let typing = typingAttributes.semantic
        styler.restyle(textStorage)
        selectedRange = selection
        typingAttributes = styler.typingAttributes(typing)
    }

    // MARK: Where the cursor is

    private var nsText: NSString { textStorage.string as NSString }

    /// The paragraphs the selection touches, line breaks included.
    var selectedParagraphs: [NSRange] {
        let whole = nsText.paragraphRange(for: selectedRange)
        var ranges: [NSRange] = []
        textStorage.attributedSubstring(from: whole).forEachParagraph { range, _ in
            ranges.append(NSRange(location: whole.location + range.location, length: range.length))
        }
        return ranges.filter { $0.length > 0 }
    }

    var paragraphFormat: ParagraphFormat {
        let range = nsText.paragraphRange(for: NSRange(location: selectedRange.location, length: 0))
        guard range.length > 0 else { return ParagraphFormat(attributes: typingAttributes) }
        return ParagraphFormat(attributes: textStorage.attributes(at: range.location, effectiveRange: nil))
    }

    var inlineFormat: InlineFormat {
        guard selectedRange.length > 0 else { return InlineFormat(attributes: typingAttributes) }
        return InlineFormat(attributes: textStorage.attributes(at: selectedRange.location, effectiveRange: nil))
    }

    private var paragraphIsEmpty: Bool {
        let range = nsText.paragraphRange(for: NSRange(location: selectedRange.location, length: 0))
        return nsText.substring(with: range).allSatisfy(\.isNewline)
    }

    private var atParagraphStart: Bool {
        selectedRange.length == 0
            && nsText.paragraphRange(for: NSRange(location: selectedRange.location, length: 0)).location == selectedRange.location
    }

    // MARK: Formatting

    func updateParagraphs(_ change: (inout ParagraphFormat) -> Void) {
        for range in selectedParagraphs {
            var format = ParagraphFormat(attributes: textStorage.attributes(at: range.location, effectiveRange: nil))
            change(&format)
            var attributes = TextAttributes()
            format.apply(to: &attributes)
            for key in [NSAttributedString.Key.richStyle, .richList, .richIndent] { textStorage.removeAttribute(key, range: range) }
            textStorage.addAttributes(attributes, range: range)
        }
        var typing = typingAttributes.semantic
        var format = ParagraphFormat(attributes: typing)
        change(&format)
        format.apply(to: &typing)
        typingAttributes = typing
        restyle()
        onFormattingChange()
    }

    func updateInline(_ change: (inout InlineFormat) -> Void) {
        if selectedRange.length > 0 {
            textStorage.enumerateAttributes(in: selectedRange) { attributes, range, _ in
                var semantic = attributes.semantic
                var format = InlineFormat(attributes: semantic)
                change(&format)
                format.apply(to: &semantic)
                textStorage.setAttributes(semantic, range: range)
            }
        }
        var typing = typingAttributes.semantic
        var format = InlineFormat(attributes: typing)
        change(&format)
        format.apply(to: &typing)
        typingAttributes = typing
        restyle()
        onFormattingChange()
    }

    /// A list button: puts the paragraphs in that kind of list, or takes them
    /// out when they already are.
    func toggleList(_ kind: RichBlock.List) {
        let off = paragraphFormat.list == kind
        updateParagraphs { format in
            format.list = off ? nil : kind
            if format.style != .body, !off { format.style = .body }
        }
    }

    func indent(by step: Int) {
        updateParagraphs { $0.indent = min(max($0.indent + step, 0), RichBlock.maxIndent) }
    }

    // MARK: Typing

    override func insertText(_ text: String) {
        guard text == "\n" else { return super.insertText(text) }
        let format = paragraphFormat
        if format.list != nil, paragraphIsEmpty {
            updateParagraphs { $0.list = nil }
            return
        }
        // The view forgets what text means at a line break, so the new line is
        // told: the same list and indent, and ordinary text after a heading,
        // which is one line.
        var next = format
        if next.style != .code { next.style = .body }
        var typing = typingAttributes.semantic
        next.apply(to: &typing)
        super.insertText(text)
        typingAttributes = styler?.typingAttributes(typing) ?? typing
        if paragraphIsEmpty, next != format {
            updateParagraphs { $0 = next }
        }
    }

    override func deleteBackward() {
        let format = paragraphFormat
        guard atParagraphStart, format.list != nil || format.indent > 0 else { return super.deleteBackward() }
        updateParagraphs { format in
            if format.list != nil { format.list = nil } else { format.indent -= 1 }
        }
    }

    // MARK: Pasting

    /// Only plain text comes in from elsewhere, taking the formatting where it lands.
    override func paste(_ sender: Any?) {
        guard let string = UIPasteboard.general.string else { return super.paste(sender) }
        insertText(string)
    }
}
