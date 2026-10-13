import Testing
@testable import SyncdayCore

struct DayTemplateTests {
    private func occurrence(_ ruleId: Id, _ date: LocalDate, start: Minutes, minutes: Int, group: Id? = nil) -> Occurrence {
        Occurrence(
            key: "\(ruleId)@\(date)", ruleId: ruleId, activityId: "act-\(ruleId)", date: date, startMinute: start,
            durationMin: minutes, title: ruleId, priority: .high, groupId: group
        )
    }

    @Test func takesTheChosenPlansStartingThatDayInOrder() {
        let day: LocalDate = "2026-10-13"
        let items = dayTemplateItems(
            [
                occurrence("lunch", day, start: 750, minutes: 45),
                occurrence("gym", day, start: 1080, minutes: 75, group: "club"),
                occurrence("standup", day, start: 570, minutes: 15),
                occurrence("hidden", day, start: 600, minutes: 30),
            ],
            on: day, including: ["lunch", "gym", "standup"]
        )
        #expect(items.map(\.title) == ["standup", "lunch", "gym"])
        #expect(items.last == DayTemplateItem(
            activityId: "act-gym", title: "gym", startMinute: 1080, durationMin: 75, priority: .high, groupId: "club"
        ))
    }

    @Test func aNightBegunTheEveningBeforeIsLeftOutButOneRunningPastMidnightKeepsItsLength() {
        let day: LocalDate = "2026-10-13"
        let items = dayTemplateItems(
            [occurrence("lastNight", "2026-10-12", start: 1380, minutes: 480), occurrence("tonight", day, start: 1380, minutes: 480)],
            on: day, including: ["lastNight", "tonight"]
        )
        #expect(items.map(\.title) == ["tonight"])
        #expect(items.first?.durationMin == 480)
    }

    @Test func spanRunsFromTheFirstStartToTheLastEnd() {
        let template = DayTemplate(
            id: "t", name: "Workday",
            items: [
                DayTemplateItem(activityId: "a", startMinute: 540, durationMin: 480),
                DayTemplateItem(activityId: "b", startMinute: 420, durationMin: 30),
            ],
            createdAt: "", updatedAt: ""
        )
        #expect(template.span?.start == 420)
        #expect(template.span?.end == 1020)
        #expect(DayTemplate(id: "e", name: "Empty", items: [], createdAt: "", updatedAt: "").span == nil)
    }
}
