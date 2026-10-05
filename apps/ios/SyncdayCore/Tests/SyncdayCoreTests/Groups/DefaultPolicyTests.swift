import Testing
@testable import SyncdayCore

struct DefaultPolicyTests {
    @Test func eachTypeStartsItsGroupWithTheMatchingPolicy() {
        #expect(AccountType.personal.defaultEventPolicy == .everyone)
        #expect(AccountType.family.defaultEventPolicy == .everyone)
        #expect(AccountType.business.defaultEventPolicy == .editors)
        #expect(AccountType.group.defaultEventPolicy == .owner)
    }

    @Test func onlyTypesBuiltAroundOtherPeopleCreateAGroup() {
        #expect(AccountType.allCases.filter(\.profile.createsGroup) == [.family, .business, .group])
    }
}
