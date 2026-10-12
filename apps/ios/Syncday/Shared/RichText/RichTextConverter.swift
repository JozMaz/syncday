import SyncdayCore
import UIKit

/// Between a stored note and the editor's text, by meaning only; how it looks
/// is the styler's business.
enum RichTextConverter {
    static func text(_ note: RichNote) -> NSMutableAttributedString {
        let text = NSMutableAttributedString()
        for (index, block) in note.blocks.enumerated() {
            var paragraph = TextAttributes()
            ParagraphFormat(block).apply(to: &paragraph)
            for run in block.runs {
                var attributes = paragraph
                InlineFormat(run).apply(to: &attributes)
                text.append(NSAttributedString(string: run.text, attributes: attributes))
            }
            if index < note.blocks.count - 1 {
                text.append(NSAttributedString(string: "\n", attributes: paragraph))
            }
        }
        return text
    }

    static func note(_ text: NSAttributedString) -> RichNote {
        var blocks: [RichBlock] = []
        text.forEachParagraph { range, content in
            let format = range.length > 0 ? ParagraphFormat(attributes: text.attributes(at: range.location, effectiveRange: nil)) : ParagraphFormat()
            var runs: [RichRun] = []
            if content.length > 0 {
                text.enumerateAttributes(in: content) { attributes, runRange, _ in
                    runs.append(InlineFormat(attributes: attributes).run(text.attributedSubstring(from: runRange).string))
                }
            }
            blocks.append(RichBlock(style: format.style, list: format.list, indent: format.indent, runs: runs))
        }
        return RichNote(blocks: blocks).normalised()
    }
}

extension NSAttributedString {
    /// Each paragraph with and without its line break, the last one included
    /// even when it is empty.
    func forEachParagraph(_ body: (_ range: NSRange, _ content: NSRange) -> Void) {
        let string = self.string as NSString
        var location = 0
        repeat {
            let range = string.paragraphRange(for: NSRange(location: location, length: 0))
            var content = range
            if content.length > 0, string.character(at: NSMaxRange(content) - 1) == 10 { content.length -= 1 }
            body(range, content)
            location = NSMaxRange(range)
        } while location < string.length
    }
}
