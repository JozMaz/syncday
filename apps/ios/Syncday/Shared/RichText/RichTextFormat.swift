import SyncdayCore
import UIKit

/// What a stretch of note text means, kept beside how it looks. The editor
/// reads these back into a `RichNote` and draws fonts and colours from them,
/// so how a note looks never has to be guessed from its fonts.
extension NSAttributedString.Key {
    static let richStyle = NSAttributedString.Key("syncday.rich.style")
    static let richList = NSAttributedString.Key("syncday.rich.list")
    static let richIndent = NSAttributedString.Key("syncday.rich.indent")
    static let richBold = NSAttributedString.Key("syncday.rich.bold")
    static let richItalic = NSAttributedString.Key("syncday.rich.italic")
    static let richUnderline = NSAttributedString.Key("syncday.rich.underline")
    static let richStrikethrough = NSAttributedString.Key("syncday.rich.strikethrough")
    static let richColor = NSAttributedString.Key("syncday.rich.color")
    static let richHighlight = NSAttributedString.Key("syncday.rich.highlight")

    static let richKeys: Set<NSAttributedString.Key> = [
        .richStyle, .richList, .richIndent, .richBold, .richItalic, .richUnderline, .richStrikethrough, .richColor,
        .richHighlight,
    ]
}

typealias TextAttributes = [NSAttributedString.Key: Any]

/// The formatting a whole paragraph shares.
struct ParagraphFormat: Equatable {
    var style = RichBlock.Style.body
    var list: RichBlock.List?
    var indent = 0

    init(style: RichBlock.Style = .body, list: RichBlock.List? = nil, indent: Int = 0) {
        self.style = style
        self.list = list
        self.indent = indent
    }

    init(_ block: RichBlock) {
        self.init(style: block.style, list: block.list, indent: block.indent)
    }

    init(attributes: TextAttributes) {
        style = (attributes[.richStyle] as? String).flatMap(RichBlock.Style.init) ?? .body
        list = (attributes[.richList] as? String).flatMap(RichBlock.List.init)
        indent = attributes[.richIndent] as? Int ?? 0
    }

    func apply(to attributes: inout TextAttributes) {
        attributes[.richStyle] = style == .body ? nil : style.rawValue
        attributes[.richList] = list?.rawValue
        attributes[.richIndent] = indent == 0 ? nil : indent
    }
}

/// The formatting a run of characters carries.
struct InlineFormat: Equatable {
    var bold = false
    var italic = false
    var underline = false
    var strikethrough = false
    var color: ColorKey?
    var highlight: RichRun.Highlight?

    init() {}

    init(_ run: RichRun) {
        bold = run.bold
        italic = run.italic
        underline = run.underline
        strikethrough = run.strikethrough
        color = run.color
        highlight = run.highlight
    }

    init(attributes: TextAttributes) {
        bold = attributes[.richBold] as? Bool ?? false
        italic = attributes[.richItalic] as? Bool ?? false
        underline = attributes[.richUnderline] as? Bool ?? false
        strikethrough = attributes[.richStrikethrough] as? Bool ?? false
        color = (attributes[.richColor] as? String).flatMap(ColorKey.init)
        highlight = (attributes[.richHighlight] as? String).flatMap(RichRun.Highlight.init)
    }

    func run(_ text: String) -> RichRun {
        RichRun(
            text, bold: bold, italic: italic, underline: underline, strikethrough: strikethrough, color: color,
            highlight: highlight
        )
    }

    func apply(to attributes: inout TextAttributes) {
        attributes[.richBold] = bold ? true : nil
        attributes[.richItalic] = italic ? true : nil
        attributes[.richUnderline] = underline ? true : nil
        attributes[.richStrikethrough] = strikethrough ? true : nil
        attributes[.richColor] = color?.rawValue
        attributes[.richHighlight] = highlight?.rawValue
    }
}

extension TextAttributes {
    /// Only what the text means, without how it was drawn.
    var semantic: TextAttributes {
        filter { NSAttributedString.Key.richKeys.contains($0.key) }
    }
}
