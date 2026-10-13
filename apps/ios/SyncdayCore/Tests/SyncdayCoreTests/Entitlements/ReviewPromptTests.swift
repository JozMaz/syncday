import Foundation
import Testing
@testable import SyncdayCore

struct ReviewPromptTests {
    private let start = Date(timeIntervalSince1970: 1_790_000_000)
    private func day(_ offset: Double) -> Date { start.addingTimeInterval(offset * 86_400) }

    private func seasoned() -> ReviewPromptState {
        var state = ReviewPromptState(firstSeen: start)
        for date in ["2026-10-01", "2026-10-02", "2026-10-03"] as [LocalDate] { state.recordGoodDay(date) }
        return state
    }

    @Test func waitsForAWeekOfUseAndThreeGoodDays() {
        #expect(!ReviewPromptState().shouldAsk(now: day(30), version: "1.0"))
        #expect(!seasoned().shouldAsk(now: day(6), version: "1.0"))
        var twoDays = ReviewPromptState(firstSeen: start)
        twoDays.recordGoodDay("2026-10-01")
        twoDays.recordGoodDay("2026-10-01")
        twoDays.recordGoodDay("2026-10-02")
        #expect(!twoDays.shouldAsk(now: day(30), version: "1.0"))
        #expect(seasoned().shouldAsk(now: day(7), version: "1.0"))
    }

    @Test func asksOncePerVersionAndMonthsApart() {
        var state = seasoned()
        state.asked(now: day(10), version: "1.0")
        #expect(!state.shouldAsk(now: day(200), version: "1.0"))
        #expect(!state.shouldAsk(now: day(60), version: "1.1"))
        #expect(state.shouldAsk(now: day(130), version: "1.1"))
    }

    @Test func keepsOnlyTheLatestGoodDays() {
        var state = ReviewPromptState()
        for offset in 0..<15 { state.recordGoodDay(LocalDate("2026-10-01").adding(days: offset)) }
        #expect(state.goodDays.count == 10)
        #expect(state.goodDays.last == LocalDate("2026-10-15"))
    }
}
