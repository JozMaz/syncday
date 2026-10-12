import SyncdayCore
import SyncdayUI
import SwiftUI
import UIKit

/// Draws a note from what its text means: fonts from the paragraph style and
/// inline formatting, colours from the theme, and list markers from TextKit.
struct RichTextStyler {
    static let indentStep: CGFloat = 22

    let theme: Theme

    func font(_ style: RichBlock.Style, bold: Bool = false, italic: Bool = false) -> UIFont {
        let base: UIFont = switch style {
        case .title: .preferredFont(forTextStyle: .title1).adding(.traitBold)
        case .heading: .preferredFont(forTextStyle: .title3).adding(.traitBold)
        case .subheading: .preferredFont(forTextStyle: .headline)
        case .body: .preferredFont(forTextStyle: .body)
        case .code: .monospacedSystemFont(ofSize: UIFont.preferredFont(forTextStyle: .callout).pointSize, weight: .regular)
        }
        var traits = UIFontDescriptor.SymbolicTraits()
        if bold { traits.insert(.traitBold) }
        if italic { traits.insert(.traitItalic) }
        return base.adding(traits)
    }

    /// Every paragraph redrawn; notes are short, and numbering depends on the
    /// paragraphs before, so a partial pass would get lists wrong.
    func restyle(_ text: NSMutableAttributedString) {
        var lists = ListNesting()
        text.beginEditing()
        text.forEachParagraph { range, _ in
            guard range.length > 0 else { return }
            let format = ParagraphFormat(attributes: text.attributes(at: range.location, effectiveRange: nil))
            let paragraph = paragraphStyle(format, lists: lists.next(format))
            text.enumerateAttributes(in: range) { attributes, runRange, _ in
                text.setAttributes(styled(attributes.semantic, paragraph: paragraph), range: runRange)
            }
        }
        text.endEditing()
    }

    /// What the next typed character gets, from what it means.
    func typingAttributes(_ semantic: TextAttributes) -> TextAttributes {
        let format = ParagraphFormat(attributes: semantic)
        var lists = ListNesting()
        return styled(semantic.semantic, paragraph: paragraphStyle(format, lists: lists.next(format)))
    }

    private func styled(_ semantic: TextAttributes, paragraph: NSParagraphStyle) -> TextAttributes {
        let format = ParagraphFormat(attributes: semantic)
        let inline = InlineFormat(attributes: semantic)
        var attributes = semantic
        attributes[.paragraphStyle] = paragraph
        attributes[.font] = font(format.style, bold: inline.bold, italic: inline.italic)
        attributes[.foregroundColor] = UIColor(textColor(inline))
        if let highlight = inline.highlight {
            attributes[.backgroundColor] = UIColor(Color(theme.ramp(highlight.colorKey).soft))
        }
        if inline.underline { attributes[.underlineStyle] = NSUnderlineStyle.single.rawValue }
        if inline.strikethrough { attributes[.strikethroughStyle] = NSUnderlineStyle.single.rawValue }
        return attributes
    }

    private func textColor(_ inline: InlineFormat) -> Color {
        if let color = inline.color ?? inline.highlight?.colorKey { return Color(theme.ramp(color).text) }
        return theme.text
    }

    private func paragraphStyle(_ format: ParagraphFormat, lists: [NSTextList]) -> NSParagraphStyle {
        let style = NSMutableParagraphStyle()
        let indent = CGFloat(format.indent + (format.list == nil ? 0 : 1)) * Self.indentStep
        style.firstLineHeadIndent = indent
        style.headIndent = indent
        style.textLists = lists
        switch format.style {
        case .title: style.paragraphSpacingBefore = 6
        case .heading: style.paragraphSpacingBefore = 4
        case .subheading: style.paragraphSpacingBefore = 2
        case .body, .code: break
        }
        style.paragraphSpacing = format.style == .code ? 0 : 3
        return style
    }
}

/// The lists open at each indent, so consecutive items share one list and
/// number on from each other, and a plain paragraph ends them all.
private struct ListNesting {
    private var open: [(kind: RichBlock.List, list: NSTextList)] = []

    mutating func next(_ format: ParagraphFormat) -> [NSTextList] {
        guard let kind = format.list else {
            open.removeAll()
            return []
        }
        let level = format.indent
        if open.count > level + 1 { open.removeLast(open.count - level - 1) }
        if open.count == level + 1, open[level].kind != kind { open.removeLast() }
        while open.count <= level {
            open.append((kind, NSTextList(markerFormat: kind.marker, options: 0)))
        }
        return open.map(\.list)
    }
}

extension RichBlock.List {
    var marker: NSTextList.MarkerFormat {
        switch self {
        case .bullet: .disc
        case .dash: .hyphen
        case .number: NSTextList.MarkerFormat("{decimal}.")
        }
    }
}

extension RichRun.Highlight {
    var colorKey: ColorKey {
        switch self {
        case .purple: .purple
        case .pink: .pink
        case .orange: .orange
        case .mint: .mint
        case .blue: .blue
        }
    }
}

private extension UIFont {
    func adding(_ traits: UIFontDescriptor.SymbolicTraits) -> UIFont {
        guard !traits.isEmpty,
              let descriptor = fontDescriptor.withSymbolicTraits(fontDescriptor.symbolicTraits.union(traits))
        else { return self }
        return UIFont(descriptor: descriptor, size: 0)
    }
}
