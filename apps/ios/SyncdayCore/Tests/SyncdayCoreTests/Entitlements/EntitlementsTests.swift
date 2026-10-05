import Testing
@testable import SyncdayCore

private let settings = UserSettings(accentLight: .green, accentDark: .pink, timeZone: "UTC")

struct EffectiveAccentTests {
    @Test func keepsTheChosenAccentForPro() {
        #expect(effectiveAccent(settings, .light, .pro) == .green)
        #expect(effectiveAccent(settings, .dark, .pro) == .pink)
    }

    @Test func fallsBackToTheFreeDefaultWithoutTouchingTheStoredChoice() {
        #expect(effectiveAccent(settings, .light, .free) == .blue)
        #expect(effectiveAccent(settings, .dark, .free) == .indigo)
    }
}

struct IsAccentLockedTests {
    @Test func leavesOnlyTheDefaultOpenOnFree() {
        #expect(isAccentLocked(.blue, .light, .free) == false)
        #expect(isAccentLocked(.green, .light, .free) == true)
        #expect(isAccentLocked(.blue, .dark, .free) == true)
        #expect(isAccentLocked(.green, .light, .pro) == false)
    }
}

struct IsFeatureAllowedTests {
    @Test func opensEveryFeatureForProAndNoneForFree() {
        for feature in PremiumFeature.allCases {
            #expect(isFeatureAllowed(.pro, feature))
            #expect(!isFeatureAllowed(.free, feature))
        }
    }
}

struct EffectiveThemeIdTests {
    @Test func keepsAChosenThemeOnlyOnPro() {
        #expect(effectiveThemeId(.paper, .pro) == .paper)
        #expect(effectiveThemeId(.paper, .free) == .default)
    }
}
