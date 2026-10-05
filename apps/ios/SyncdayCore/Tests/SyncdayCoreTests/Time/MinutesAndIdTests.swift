import Foundation
import Testing
@testable import SyncdayCore

struct MinutesTests {
    @Test func formatsAndParsesClockTimes() {
        #expect(formatMinutes(545) == "09:05")
        #expect(formatMinutes(-30) == "23:30")
        #expect(formatMinutes(1500) == "01:00")
        #expect(parseMinutes("9:05") == 545)
        #expect(parseMinutes("24:00") == nil)
        #expect(parseMinutes("09:5") == nil)
    }

    @Test func formatsDurations() {
        #expect(formatDuration(45) == "45m")
        #expect(formatDuration(120) == "2h")
        #expect(formatDuration(95) == "1h 35m")
        #expect(formatDuration(-5) == "0m")
    }

    @Test func roundsHalfUpLikeJavaScript() {
        #expect(roundToStep(7, 5) == 5)
        #expect(roundToStep(8, 5) == 10)
        #expect(roundToStep(-25, 10) == -20)
    }

    @Test func masksWeekdays() {
        #expect(WeekdayMask.workdays.rawValue == 0b011_1110)
        #expect(WeekdayMask.weekend.weekdays == [.sunday, .saturday])
        #expect(WeekdayMask.all.contains(.wednesday))
    }
}

struct IdTests {
    @Test func embedsTheTimestamp() {
        let now = Date(timeIntervalSince1970: 1_790_000_000.5)
        let id = newId(now: now)
        #expect(timestampOf(id) == 1_790_000_000_500)
        #expect(id.count == 36)
        #expect(Array(id)[14] == "7")
    }

    @Test func sortsByCreationTime() {
        let earlier = newId(now: Date(timeIntervalSince1970: 1_000))
        let later = newId(now: Date(timeIntervalSince1970: 2_000))
        #expect(earlier < later)
    }
}
