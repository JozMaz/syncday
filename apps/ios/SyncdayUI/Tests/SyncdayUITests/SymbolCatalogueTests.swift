import SyncdayCore
import Testing
@testable import SyncdayUI

#if canImport(AppKit)
import AppKit

private func isSystemSymbol(_ name: String) -> Bool {
    NSImage(systemSymbolName: name, accessibilityDescription: nil) != nil
}

/// A stored symbol is plain text, so a mistyped name would only ever show up
/// as an empty tile. The host's symbol catalogue catches it here instead.
struct SymbolNameTests {
    @Test func acceptsEveryActivityPreset() {
        #expect(activityPresets.map(\.symbol).filter { !isSystemSymbol($0) } == [])
    }

    @Test func acceptsThePickerCatalogueAndItsDefault() {
        #expect(SymbolCatalogue.all.filter { !isSystemSymbol($0) } == [])
        #expect(isSystemSymbol(SymbolCatalogue.defaultSymbol))
    }

    @Test func rejectsAMadeUpName() {
        #expect(!isSystemSymbol("not.a.real.symbol"))
    }
}
#endif

struct SymbolCatalogueTests {
    @Test func listsNoDuplicatesInThePicker() {
        #expect(Set(SymbolCatalogue.all).count == SymbolCatalogue.all.count)
    }

    @Test func offersItsOwnDefault() {
        #expect(SymbolCatalogue.all.contains(SymbolCatalogue.defaultSymbol))
    }
}
