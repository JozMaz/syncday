import Foundation
import Testing
@testable import DayoCore

struct PaywallBenefitsTests {
    @Test func ordersByAccountTypeWithPersonalAsTheDefault() {
        #expect(paywallBenefits(for: nil, leading: nil) == [.habits, .smartPlanning, .focus, .themes, .advancedInsights, .largeGroups])
        #expect(paywallBenefits(for: .business, leading: nil).first == .largeGroups)
    }

    @Test func leadsWithTheBenefitBehindTheGatedFeature() {
        #expect(paywallBenefits(for: .personal, leading: .advancedInsights).first == .advancedInsights)
        #expect(paywallBenefits(for: .personal, leading: .customAccent).first == .themes)
        #expect(paywallBenefits(for: .family, leading: .liveActivity).first == .focus)
    }

    @Test func showsEveryBenefitExactlyOnce() {
        for type in AccountType.allCases {
            #expect(Set(paywallBenefits(for: type, leading: .appIcons)) == Set(PremiumFeature.benefits))
            #expect(paywallBenefits(for: type, leading: nil).count == PremiumFeature.benefits.count)
        }
    }
}

struct PricingTests {
    @Test func reportsTheYearlySavingAsAWholePercentage() {
        #expect(yearlySaving(yearly: 29.99, monthly: 4.99) == 50)
        #expect(yearlySaving(yearly: 59.88, monthly: 4.99) == nil)
        #expect(yearlySaving(yearly: 57, monthly: 4.99) == nil)
        #expect(yearlySaving(yearly: 10, monthly: 0) == nil)
    }

    @Test func tellsTrialsInDaysOrMonths() {
        #expect(BillingPeriod(value: 1, unit: .week).trialLength == .days(7))
        #expect(BillingPeriod(value: 3, unit: .day).trialLength == .days(3))
        #expect(BillingPeriod(value: 1, unit: .month).trialLength == .months(1))
        #expect(BillingPeriod(value: 1, unit: .year).trialLength == .months(12))
    }
}
