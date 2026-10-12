import Testing
@testable import SyncdayCore

struct TextLimitTests {
    @Test func leavesTextWithinTheLimitAlone() {
        #expect("Water".clipped(toUTF16: 5) == "Water")
        #expect("".clipped(toUTF16: 0) == "")
    }

    @Test func cutsTextOverTheLimit() {
        #expect("Morning run".clipped(toUTF16: 7) == "Morning")
        #expect(String(repeating: "a", count: 81).clipped(toUTF16: TextLimit.name).utf16.count == 80)
    }

    @Test func countsAsTheServerDoesAndNeverSplitsACharacter() {
        let family = "👨‍👩‍👧"
        #expect(family.utf16.count == 8)
        #expect("ab\(family)".clipped(toUTF16: 9) == "ab")
        #expect("ab\(family)".clipped(toUTF16: 10) == "ab\(family)")
        #expect("Čeština".clipped(toUTF16: 3) == "Češ")
    }
}
