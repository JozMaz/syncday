import Testing
@testable import SyncdayCore

private func occurrence(_ activityId: Id, _ durationMin: Int) -> Occurrence {
    Occurrence(
        key: "\(activityId):\(durationMin)", ruleId: "r1", activityId: activityId, date: "2026-08-24",
        startMinute: 540, durationMin: durationMin
    )
}

struct SummariseByActivityTests {
    @Test func addsUpMinutesPerActivity() {
        let summary = summariseByActivity([occurrence("work", 120), occurrence("gym", 60), occurrence("work", 60)])
        #expect(summary.totals == [
            ActivityTotal(activityId: "work", minutes: 180, share: 0.75),
            ActivityTotal(activityId: "gym", minutes: 60, share: 0.25),
        ])
        #expect(summary.totalMinutes == 240)
    }

    @Test func namesTheBusiestActivity() {
        let summary = summariseByActivity([occurrence("sleep", 480), occurrence("work", 240)])
        #expect(summary.busiestActivityId == "sleep")
    }

    @Test func handlesAnEmptyRangeWithoutDividingByZero() {
        #expect(summariseByActivity([]) == RangeSummary(totals: [], totalMinutes: 0, busiestActivityId: nil))
    }

    @Test func ignoresZeroLengthBlocks() {
        let summary = summariseByActivity([occurrence("work", 0), occurrence("gym", 30)])
        #expect(summary.totals.map(\.activityId) == ["gym"])
        #expect(summary.totalMinutes == 30)
    }

    @Test func sharesAlwaysAddUpToTheWhole() {
        let summary = summariseByActivity([occurrence("a", 50), occurrence("b", 30), occurrence("c", 20)])
        let sum = summary.totals.reduce(0) { $0 + $1.share }
        #expect(abs(sum - 1) < 0.005)
    }

    @Test func breaksTiesPredictably() {
        let summary = summariseByActivity([occurrence("b", 60), occurrence("a", 60)])
        #expect(summary.totals.map(\.activityId) == ["a", "b"])
    }
}

struct DailyAverageTests {
    @Test func dividesAcrossTheRange() {
        #expect(dailyAverage(700, 7) == 100)
    }

    @Test func roundsToWholeMinutes() {
        #expect(dailyAverage(100, 3) == 33)
    }

    @Test func refusesToDivideByZero() {
        #expect(dailyAverage(100, 0) == 0)
    }
}
