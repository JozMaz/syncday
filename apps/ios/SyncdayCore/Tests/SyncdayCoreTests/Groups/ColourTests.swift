import Testing
@testable import SyncdayCore

struct DefaultProfileColourTests {
    @Test func alwaysLandsOnARealColour() {
        for id in ["a", "01a03900-0000-7000-8000-000000000001", "", "ěščřž"] {
            #expect(ColorKey.allCases.contains(defaultProfileColour(id)))
        }
    }

    @Test func isTheSameEveryTimeSoItMatchesAcrossDevices() {
        let id = "01a03900-0000-7000-8000-000000000001"
        #expect(defaultProfileColour(id) == defaultProfileColour(id))
    }

    @Test func separatesIdsThatDifferByOneCharacter() {
        #expect(defaultProfileColour("user-1") != defaultProfileColour("user-2"))
    }

    @Test func spreadsSequentialIdsAcrossMostOfThePalette() {
        // Ids are UUIDv7, so consecutive accounts share a long prefix.
        let base = "01a03900-0000-7000-8000-0000000000"
        let used = Set((0..<40).map { index in
            defaultProfileColour(base + (index < 10 ? "0\(index)" : "\(index)"))
        })
        #expect(Double(used.count) > Double(ColorKey.allCases.count) / 2)
    }
}

struct ProfileColourTests {
    @Test func prefersWhatTheyChose() {
        #expect(profileColour(id: "anything", color: .teal) == .teal)
    }

    @Test func fallsBackToTheOneTheyWereGiven() {
        let id = "user-1"
        #expect(profileColour(id: id, color: nil) == defaultProfileColour(id))
    }
}
