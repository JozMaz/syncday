import Testing
@testable import SyncdayCore

private func segment(_ key: String, _ startMinute: Minutes, _ endMinute: Minutes) -> DaySegment {
    makeSegment(key: key, startMinute: startMinute, endMinute: endMinute)
}

struct DayViewLayoutTests {
    private let work = segment("work", 540, 1020)

    @Test func keepsTheEventInTheFirstColumnAndGivesClashesTheNext() {
        let layout = dayViewLayout(work, [segment("lunch", 750, 795)])
        #expect(layout.columns == 2)
        #expect(layout.placed.map { [$0.segment.key, "\($0.column)"] } == [["work", "0"], ["lunch", "1"]])
    }

    @Test func addsAColumnOnlyWhenClashesRunAtTheSameTimeAsEachOther() {
        let layout = dayViewLayout(work, [segment("review", 810, 855), segment("quarterly", 840, 930), segment("standup", 570, 585)])
        let column = { (key: String) in layout.placed.first { $0.segment.key == key }?.column }
        #expect(layout.columns == 3)
        #expect(column("standup") == 1)
        #expect(column("review") == 1)
        #expect(column("quarterly") == 2)
    }

    @Test func roundsTheAxisOutToWholeHoursAndSpacesTheLabels() {
        let layout = dayViewLayout(segment("a", 570, 600), [segment("b", 585, 650)])
        #expect(layout.axis == Gap(startMinute: 540, endMinute: 660))
        #expect(layout.hours == [540, 600, 660])
        #expect(dayViewLayout(work, []).hours == [540, 660, 780, 900, 1020])
    }
}
