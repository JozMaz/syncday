import Testing
@testable import SyncdayCore

struct HealthStepsTests {
    @Test func onlyStepGoalsCountFromHealth() {
        let steps = Habit(
            id: "h1", name: "Steps", symbol: "figure.walk", color: .green, kind: .counter, unit: .steps, target: 8000,
            step: 1000, windowFrom: 480, windowTo: 1200, sortOrder: 0, isArchived: false, createdAt: "t", updatedAt: "t"
        )
        var water = steps
        water.unit = .ml
        water.kind = .water
        #expect(countsHealthSteps(steps))
        #expect(!countsHealthSteps(water))
    }

    @Test func theDaysLogIdIsTheSameOnEveryDeviceAndAValidUUID() {
        let id = healthStepsLogId(userId: "u1", habitId: "h1", date: "2026-10-13")
        #expect(id == healthStepsLogId(userId: "u1", habitId: "h1", date: "2026-10-13"))
        #expect(id != healthStepsLogId(userId: "u2", habitId: "h1", date: "2026-10-13"))
        #expect(id != healthStepsLogId(userId: "u1", habitId: "h1", date: "2026-10-14"))
        #expect(id.wholeMatch(of: /[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}/) != nil)
    }

    @Test func topsUpWhatWasLoggedByHandWithoutCountingTwice() {
        #expect(healthStepsTopUp(steps: 5200, loggedByHand: 0) == 5200)
        #expect(healthStepsTopUp(steps: 5200, loggedByHand: 2000) == 3200)
        #expect(healthStepsTopUp(steps: 1500, loggedByHand: 2000) == 0)
    }
}
