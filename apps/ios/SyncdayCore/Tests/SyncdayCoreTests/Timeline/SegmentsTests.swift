import Testing
@testable import SyncdayCore

private let sleep = makeRule(id: "rule-sleep", startMinute: 1320, durationMin: 600, freq: .daily, startDate: "2026-08-01")

private func sleepSegments(_ date: LocalDate) -> [DaySegment] {
    segmentsForDay(expandDay([sleep], [], on: date), date)
}

struct SegmentsForDayTests {
    @Test func splitsANightSpanningBlockIntoATailAndAHead() throws {
        let segments = sleepSegments("2026-08-25")
        try #require(segments.count == 2)

        let head = segments[0], tail = segments[1]
        #expect(head.startMinute == 0)
        #expect(head.endMinute == 480)
        #expect(head.continuesFromPrevDay)
        #expect(!head.continuesToNextDay)
        #expect(tail.startMinute == 1320)
        #expect(tail.endMinute == 1440)
        #expect(!tail.continuesFromPrevDay)
        #expect(tail.continuesToNextDay)
    }

    @Test func remembersWhichDayTheBlockActuallyStartedOn() throws {
        let segments = sleepSegments("2026-08-25")
        try #require(segments.count == 2)
        #expect(segments[0].date == "2026-08-25")
        #expect(segments[0].occurrenceDate == "2026-08-24")
        #expect(segments[1].date == "2026-08-25")
        #expect(segments[1].occurrenceDate == "2026-08-25")
    }

    @Test func givesTheTwoHalvesDistinctKeysButASharedOccurrenceKey() throws {
        let segments = sleepSegments("2026-08-25")
        try #require(segments.count == 2)
        let head = segments[0], tail = segments[1]
        #expect(head.key != tail.key)
        #expect(head.occurrenceKey != tail.occurrenceKey)
        #expect(head.date == tail.date)
    }

    @Test func dropsZeroLengthBlocks() {
        let empty = makeRule(durationMin: 0, startDate: "2026-08-24")
        #expect(segmentsForDay(expandDay([empty], [], on: "2026-08-24"), "2026-08-24") == [])
    }

    @Test func sortsByStartTime() {
        let later = makeRule(startMinute: 900, startDate: "2026-08-24")
        let earlier = makeRule(startMinute: 480, startDate: "2026-08-24")
        let segments = segmentsForDay(expandDay([later, earlier], [], on: "2026-08-24"), "2026-08-24")
        #expect(segments.map(\.startMinute) == [480, 900])
    }
}

struct FindGapsTests {
    @Test func reportsFreeTimeBetweenBlocks() {
        let gaps = findGaps(makeSegments([(480, 540), (660, 720)]))
        #expect(gaps == [Gap(startMinute: 540, endMinute: 660)])
    }

    @Test func omitsEdgesByDefaultSoAnEmptyMorningIsNotShownAsFreeTime() {
        #expect(findGaps(makeSegments([(540, 600)])) == [])
        #expect(findGaps(makeSegments([(540, 600)]), GapOptions(includeEdges: true)) == [
            Gap(startMinute: 0, endMinute: 540),
            Gap(startMinute: 600, endMinute: 1440),
        ])
    }

    @Test func ignoresSliversBelowTheThreshold() {
        #expect(findGaps(makeSegments([(480, 540), (545, 600)])) == [])
        #expect(findGaps(makeSegments([(480, 540), (545, 600)]), GapOptions(minMinutes: 5)).count == 1)
    }

    @Test func treatsOverlappingBlocksAsOneCoveredStretch() {
        let gaps = findGaps(makeSegments([(480, 720), (540, 600), (780, 840)]))
        #expect(gaps == [Gap(startMinute: 720, endMinute: 780)])
    }
}

struct AssignLanesTests {
    @Test func keepsSequentialBlocksInASingleLane() {
        let laid = assignLanes(makeSegments([(480, 540), (540, 600)]))
        #expect(laid.map(\.lane) == [0, 0])
        #expect(laid.map(\.laneCount) == [1, 1])
    }

    @Test func splitsOverlappingBlocksIntoSideBySideLanes() {
        let laid = assignLanes(makeSegments([(480, 720), (540, 600)]))
        #expect(laid.map(\.lane) == [0, 1])
        #expect(laid.allSatisfy { $0.laneCount == 2 })
    }

    @Test func scopesLaneCountsToEachCluster() {
        let laid = assignLanes(makeSegments([(480, 720), (540, 600), (900, 960)]))
        #expect(laid.map(\.laneCount) == [2, 2, 1])
    }
}

struct BuildDayTimelineTests {
    @Test func interleavesBlocksAndGapsInChronologicalOrder() {
        let morning = makeRule(startMinute: 480, durationMin: 60, startDate: "2026-08-24")
        let evening = makeRule(startMinute: 660, durationMin: 60, startDate: "2026-08-24")
        let segments = segmentsForDay(expandDay([morning, evening], [], on: "2026-08-24"), "2026-08-24")

        let types = buildDayTimeline(segments).map { item -> String in
            if case .gap = item { return "gap" }
            return "segment"
        }
        #expect(types == ["segment", "gap", "segment"])
    }
}
