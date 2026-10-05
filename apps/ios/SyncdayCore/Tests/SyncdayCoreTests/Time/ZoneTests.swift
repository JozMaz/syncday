import Foundation
import Testing
@testable import SyncdayCore

private let prague = TimeZone(identifier: "Europe/Prague")!

private func pragueClock(_ instant: Date) -> String {
    formatMinutes(minuteOfDay(in: prague, now: instant))
}

struct ZoneTests {
    @Test func preservesWallClockAcrossSpringForward() {
        for day: LocalDate in ["2026-03-28", "2026-03-29", "2026-03-30"] {
            #expect(pragueClock(toInstant(day, 540, in: prague)) == "09:00")
        }
    }

    @Test func preservesWallClockAcrossFallBack() {
        for day: LocalDate in ["2026-10-24", "2026-10-25", "2026-10-26"] {
            #expect(pragueClock(toInstant(day, 540, in: prague)) == "09:00")
        }
    }

    @Test func resolvesForwardWhenTheTimeDoesNotExist() {
        #expect(pragueClock(toInstant("2026-03-29", 150, in: prague)) == "03:00")
    }

    @Test func resolvesAnAmbiguousTimeToTheEarlierInstant() {
        let instant = toInstant("2026-10-25", 150, in: prague)
        #expect(pragueClock(instant) == "02:30")
        #expect(pragueClock(instant.addingTimeInterval(-3600)) == "01:30")
    }

    @Test func rollsNegativeMinutesIntoThePreviousDay() {
        let instant = toInstant("2026-08-24", -30, in: prague)
        #expect(pragueClock(instant) == "23:30")
        #expect(today(in: prague, now: instant) == "2026-08-23")
    }

    @Test func rollsMinutesBeyondMidnightIntoTheNextDay() {
        let instant = toInstant("2026-08-24", 1500, in: prague)
        #expect(pragueClock(instant) == "01:00")
        #expect(today(in: prague, now: instant) == "2026-08-25")
    }

    @Test func reportsTheMinuteOfDayItWasBuiltFrom() {
        #expect(minuteOfDay(in: prague, now: toInstant("2026-08-24", 765, in: prague)) == 765)
    }
}
