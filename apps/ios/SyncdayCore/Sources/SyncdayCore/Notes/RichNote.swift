/// A formatted note: paragraphs, each with a style, an optional list and an
/// indent, made of runs of text that share their formatting.
public struct RichNote: Equatable, Sendable {
    public var blocks: [RichBlock]

    public init(blocks: [RichBlock] = []) {
        self.blocks = blocks
    }

    /// One unformatted paragraph per line.
    public init(plainText: String) {
        blocks = plainText.isEmpty
            ? []
            : plainText.split(separator: "\n", omittingEmptySubsequences: false).map { RichBlock(text: String($0)) }
    }

    public var plainText: String {
        blocks.map(\.text).joined(separator: "\n")
    }

    public var isEmpty: Bool {
        blocks.allSatisfy { $0.text.allSatisfy(\.isWhitespace) }
    }

    /// Whether plain text says it all, so it can be stored as such.
    var isPlain: Bool {
        blocks.allSatisfy { $0.style == .body && $0.list == nil && $0.indent == 0 && $0.runs.allSatisfy(\.isPlain) }
    }

    /// Neighbouring runs with the same formatting become one, empty runs go,
    /// and blank paragraphs at the end are dropped.
    public func normalised() -> RichNote {
        var blocks = blocks.map { $0.normalised() }
        while let last = blocks.last, last.text.allSatisfy(\.isWhitespace), last.list == nil { blocks.removeLast() }
        return RichNote(blocks: blocks)
    }
}

public struct RichBlock: Equatable, Sendable {
    public enum Style: String, CaseIterable, Sendable {
        case title, heading, subheading, body, code
    }

    public enum List: String, CaseIterable, Sendable {
        case bullet, dash, number
    }

    public static let maxIndent = 4

    public var style: Style
    public var list: List?
    public var indent: Int
    public var runs: [RichRun]

    public init(style: Style = .body, list: List? = nil, indent: Int = 0, runs: [RichRun] = []) {
        self.style = style
        self.list = list
        self.indent = min(max(indent, 0), Self.maxIndent)
        self.runs = runs
    }

    public init(text: String, style: Style = .body, list: List? = nil, indent: Int = 0) {
        self.init(style: style, list: list, indent: indent, runs: text.isEmpty ? [] : [RichRun(text)])
    }

    public var text: String {
        runs.map(\.text).joined()
    }

    func normalised() -> RichBlock {
        var merged: [RichRun] = []
        for run in runs where !run.text.isEmpty {
            if let last = merged.last, last.sameFormatting(as: run) {
                merged[merged.count - 1].text += run.text
            } else {
                merged.append(run)
            }
        }
        return RichBlock(style: style, list: list, indent: indent, runs: merged)
    }
}

public struct RichRun: Equatable, Sendable {
    /// The tinted backgrounds the system formatting panel offers.
    public enum Highlight: String, CaseIterable, Sendable {
        case purple, pink, orange, mint, blue
    }

    public var text: String
    public var bold: Bool
    public var italic: Bool
    public var underline: Bool
    public var strikethrough: Bool
    /// From the app's palette, so it reads in light and dark alike.
    public var color: ColorKey?
    public var highlight: Highlight?

    public init(
        _ text: String, bold: Bool = false, italic: Bool = false, underline: Bool = false, strikethrough: Bool = false,
        color: ColorKey? = nil, highlight: Highlight? = nil
    ) {
        self.text = text
        self.bold = bold
        self.italic = italic
        self.underline = underline
        self.strikethrough = strikethrough
        self.color = color
        self.highlight = highlight
    }

    var isPlain: Bool {
        !bold && !italic && !underline && !strikethrough && color == nil && highlight == nil
    }

    func sameFormatting(as other: RichRun) -> Bool {
        var copy = other
        copy.text = text
        return copy == self
    }
}
