import Foundation

/// How a note is kept in the notes field: plain text when it has no formatting,
/// so older notes and simple ones stay readable anywhere, otherwise compact JSON
/// marked with a version. Anything that is not that JSON is read as plain text.
extension RichNote {
    private static let marker = "{\"v\":"

    public init(storage: String) {
        if storage.hasPrefix(Self.marker),
           let data = storage.data(using: .utf8),
           let stored = try? JSONDecoder().decode(StoredNote.self, from: data) {
            self = stored.note
        } else {
            self.init(plainText: storage)
        }
    }

    public var storage: String {
        let note = normalised()
        guard !note.isPlain else { return note.plainText }
        let encoder = JSONEncoder()
        encoder.outputFormatting = .sortedKeys
        let blocks = (try? encoder.encode(StoredNote(note: note).b)) ?? Data("[]".utf8)
        // Assembled by hand so the version always leads, which is how it is recognised.
        return Self.marker + "1,\"b\":" + String(decoding: blocks, as: UTF8.self) + "}"
    }
}

/// Short keys and nothing that is the default, so formatting costs little of
/// the field's length.
private struct StoredNote: Codable {
    let v: Int
    let b: [StoredBlock]

    init(note: RichNote) {
        v = 1
        b = note.blocks.map(StoredBlock.init)
    }

    var note: RichNote { RichNote(blocks: b.map(\.block)) }
}

private struct StoredBlock: Codable {
    var s: String?
    var l: String?
    var i: Int?
    var r: [StoredRun]?

    init(_ block: RichBlock) {
        s = block.style == .body ? nil : block.style.rawValue
        l = block.list?.rawValue
        i = block.indent == 0 ? nil : block.indent
        r = block.runs.isEmpty ? nil : block.runs.map(StoredRun.init)
    }

    var block: RichBlock {
        RichBlock(
            style: s.flatMap(RichBlock.Style.init) ?? .body, list: l.flatMap(RichBlock.List.init), indent: i ?? 0,
            runs: (r ?? []).map(\.run)
        )
    }
}

private struct StoredRun: Codable {
    var t: String
    var b: Bool?
    var i: Bool?
    var u: Bool?
    var s: Bool?
    var c: String?
    var h: String?

    init(_ run: RichRun) {
        t = run.text
        b = run.bold ? true : nil
        i = run.italic ? true : nil
        u = run.underline ? true : nil
        s = run.strikethrough ? true : nil
        c = run.color?.rawValue
        h = run.highlight?.rawValue
    }

    var run: RichRun {
        RichRun(
            t, bold: b ?? false, italic: i ?? false, underline: u ?? false, strikethrough: s ?? false,
            color: c.flatMap(ColorKey.init), highlight: h.flatMap(RichRun.Highlight.init)
        )
    }
}
