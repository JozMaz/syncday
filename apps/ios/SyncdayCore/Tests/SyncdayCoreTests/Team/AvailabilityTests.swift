import Testing
@testable import SyncdayCore

struct BusyForTests {
    @Test func countsGroupEventsForEveryoneOrForThemAndTheirSharedPrivateTime() {
        let group = [
            makeSegment(startMinute: 540, endMinute: 600, title: "Standup"),
            makeSegment(startMinute: 600, endMinute: 660, assigneeId: "anna"),
            makeSegment(startMinute: 700, endMinute: 760, assigneeId: "petr"),
        ]
        let own = [makeSegment(startMinute: 800, endMinute: 860, title: "Dentist")]
        let busy = busyFor("anna", group, own)
        #expect(busy.map(\.startMinute) == [540, 600, 800])
        #expect(busy.count == 3)
        #expect(busy.last?.title == nil)
    }
}

struct CommonFreeSlotsTests {
    @Test func findsTimeWhenEveryoneIsFreeWithinWorkingHours() {
        let anna = [Gap(startMinute: 540, endMinute: 600)]
        let petr = [Gap(startMinute: 570, endMinute: 660), Gap(startMinute: 720, endMinute: 780)]
        let slots = commonFreeSlots([anna, petr], SlotOptions(minMinutes: 30, dayStart: 480, dayEnd: 840))
        #expect(slots == [
            Gap(startMinute: 480, endMinute: 540),
            Gap(startMinute: 660, endMinute: 720),
            Gap(startMinute: 780, endMinute: 840),
        ])
    }

    @Test func skipsStretchesThatAreTooShortOrAlreadyPast() {
        let slots = commonFreeSlots(
            [[Gap(startMinute: 500, endMinute: 900)]],
            SlotOptions(minMinutes: 60, dayStart: 480, dayEnd: 960, notBefore: 490)
        )
        #expect(slots == [Gap(startMinute: 900, endMinute: 960)])
    }
}
