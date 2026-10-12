import Testing
@testable import SyncdayCore

struct RichNoteTests {
    private let formatted = RichNote(blocks: [
        RichBlock(text: "Release checklist", style: .title),
        RichBlock(runs: [RichRun("Ship "), RichRun("today", bold: true, color: .red), RichRun(", not later.")]),
        RichBlock(text: "Build the archive", list: .number),
        RichBlock(text: "Check \"quotes\" and \\ slashes", list: .number, indent: 1),
        RichBlock(text: "let x = 1", style: .code),
        RichBlock(runs: [RichRun("Read me", italic: true, underline: true, strikethrough: true, highlight: .mint)]),
    ])

    @Test func keepsEveryKindOfFormattingThroughStorage() {
        let stored = formatted.storage
        #expect(stored.hasPrefix("{\"v\":1,\"b\":"))
        #expect(RichNote(storage: stored) == formatted)
    }

    @Test func storesAnUnformattedNoteAsPlainText() {
        let note = RichNote(blocks: [RichBlock(text: "Bring the keys"), RichBlock(text: ""), RichBlock(text: "Call Eva")])
        #expect(note.storage == "Bring the keys\n\nCall Eva")
        #expect(RichNote(storage: note.storage) == note)
    }

    @Test func readsOlderPlainNotesLineByLine() {
        let note = RichNote(storage: "First line\nSecond {\"v\": not json")
        #expect(note.blocks.map(\.text) == ["First line", "Second {\"v\": not json"])
        #expect(note.blocks.allSatisfy { $0.style == .body && $0.list == nil })
        #expect(RichNote(storage: "{\"v\":1,broken").plainText == "{\"v\":1,broken")
        #expect(RichNote(storage: "").blocks.isEmpty)
    }

    @Test func mergesNeighbouringRunsAndDropsTrailingBlankLines() {
        let note = RichNote(blocks: [
            RichBlock(runs: [RichRun("a", bold: true), RichRun("b", bold: true), RichRun(""), RichRun("c")]),
            RichBlock(text: "  "),
            RichBlock(text: ""),
        ]).normalised()
        #expect(note.blocks.count == 1)
        #expect(note.blocks[0].runs == [RichRun("ab", bold: true), RichRun("c")])
    }

    @Test func keepsAnEmptyListItemAtTheEnd() {
        let note = RichNote(blocks: [RichBlock(text: "One", list: .bullet), RichBlock(text: "", list: .bullet)]).normalised()
        #expect(note.blocks.count == 2)
    }

    @Test func plainTextAndEmptiness() {
        #expect(formatted.plainText.hasPrefix("Release checklist\nShip today, not later.\n"))
        #expect(RichNote(storage: " \n ").isEmpty)
        #expect(!formatted.isEmpty)
    }

    @Test func clampsTheIndentAndIgnoresUnknownValues() {
        #expect(RichBlock(text: "x", indent: 9).indent == RichBlock.maxIndent)
        let stored = "{\"v\":1,\"b\":[{\"s\":\"poster\",\"l\":\"stars\",\"r\":[{\"t\":\"Hi\",\"c\":\"chartreuse\",\"h\":\"gold\"}]}]}"
        let block = RichNote(storage: stored).blocks[0]
        #expect(block.style == .body)
        #expect(block.list == nil)
        #expect(block.runs == [RichRun("Hi")])
    }
}
