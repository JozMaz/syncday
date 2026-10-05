import Testing
@testable import SyncdayCore

struct FormatReminderOffsetTests {
    @Test func namesTheZeroOffset() {
        #expect(formatReminderOffset(0) == "At time")
    }

    @Test func rendersMinutesCompactly() {
        #expect(formatReminderOffset(-1) == "1m")
        #expect(formatReminderOffset(-30) == "30m")
    }

    @Test func rendersWholeHoursAsHours() {
        #expect(formatReminderOffset(-60) == "1h")
        #expect(formatReminderOffset(-120) == "2h")
    }

    @Test func rendersDaysAndWeeksRatherThanHourMultiples() {
        #expect(formatReminderOffset(-1440) == "1 day")
        #expect(formatReminderOffset(-2880) == "2 days")
        #expect(formatReminderOffset(-10080) == "1 week")
    }

    @Test func fallsBackToMinutesOffTheLadder() {
        #expect(formatReminderOffset(-45) == "45m")
        #expect(formatReminderOffset(-90) == "90m")
    }
}

struct ReminderLadderTests {
    @Test func matchesTheOrderCalendarUses() {
        #expect(reminderOffsetLadder.map(formatReminderOffset) == [
            "At time", "1m", "2m", "5m", "10m", "15m", "30m", "1h", "2h", "1 day", "2 days", "1 week",
        ])
    }

    @Test func listsOnlyLeadTimesWithoutDuplicates() {
        #expect(reminderOffsetLadder.allSatisfy { $0 <= 0 })
        #expect(Set(reminderOffsetLadder).count == reminderOffsetLadder.count)
    }

    @Test func showsTheWholeLadderLatestFirst() {
        let shown = visibleReminderOffsets([])
        #expect(shown.count == reminderOffsetLadder.count)
        #expect(shown.first == 0)
        #expect(shown.last == -10080)
    }

    @Test func keepsALadderValueFromAppearingTwice() {
        #expect(visibleReminderOffsets([-15]).filter { $0 == -15 }.count == 1)
    }

    @Test func surfacesAValueThatIsNotOnTheLadder() {
        #expect(visibleReminderOffsets([-45]).contains(-45))
    }
}
