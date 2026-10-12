import Testing
@testable import SyncdayCore

struct EmailSuggestionTests {
    @Test(arguments: [
        ("jan@gmial.com", "jan@gmail.com"),
        ("jan@gmail.con", "jan@gmail.com"),
        ("Jan@Gmai.com", "jan@gmail.com"),
        ("eva@sezanm.cz", "eva@seznam.cz"),
        ("eva@seznam.com", "eva@seznam.cz"),
        ("eva@icloud.co", "eva@icloud.com"),
        ("petr@hotmial.com", "petr@hotmail.com"),
    ])
    func putsRightASlipInACommonDomain(typed: String, meant: String) {
        #expect(suggestedEmail(typed) == meant)
    }

    @Test(arguments: [
        "jan@gmail.com", "eva@seznam.cz", "a@me.com", "a@mail.com", "a@gmx.com", "jan@acme.cz",
        "jan@brightline.studio", "not an address", "@gmial.com", "jan@",
    ])
    func leavesAKnownOrUnrelatedDomainAlone(typed: String) {
        #expect(suggestedEmail(typed) == nil)
    }

    @Test func countsASwapOfNeighboursAsOneSlip() {
        #expect(editDistance("gmial", "gmail") == 1)
        #expect(editDistance("gmail", "gmail") == 0)
        #expect(editDistance("", "abc") == 3)
    }
}
