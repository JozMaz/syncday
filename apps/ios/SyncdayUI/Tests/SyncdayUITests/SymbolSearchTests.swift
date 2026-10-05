import Testing
@testable import SyncdayUI

struct SymbolSearchTests {
    let groups = [
        SymbolGroup(title: "Sport", symbols: ["figure.run", "bicycle", "dumbbell.fill"]),
        SymbolGroup(title: "Food", symbols: ["fork.knife", "cup.and.saucer.fill"]),
    ]

    @Test func keepsEverythingForABlankQuery() {
        #expect(SymbolCatalogue.filter(groups, query: "  ") == groups)
    }

    @Test func matchesWordsInsideSymbolNamesAndDropsEmptyGroups() {
        #expect(SymbolCatalogue.filter(groups, query: "Run") == [SymbolGroup(title: "Sport", symbols: ["figure.run"])])
    }

    @Test func needsEveryWordToMatch() {
        #expect(
            SymbolCatalogue.filter(groups, query: "cup fill") == [SymbolGroup(title: "Food", symbols: ["cup.and.saucer.fill"])]
        )
    }

    @Test func keepsAWholeGroupWhenItsNameMatches() {
        #expect(SymbolCatalogue.filter(groups, query: "food") == [groups[1]])
    }

    @Test func findsNothingForAnUnknownWord() {
        #expect(SymbolCatalogue.filter(groups, query: "submarine").isEmpty)
    }
}
