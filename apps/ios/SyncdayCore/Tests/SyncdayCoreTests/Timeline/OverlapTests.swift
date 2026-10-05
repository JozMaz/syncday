import Testing
@testable import SyncdayCore

private func span(_ startMinute: Minutes, _ endMinute: Minutes) -> Gap {
    Gap(startMinute: startMinute, endMinute: endMinute)
}

struct OverlapWindowTests {
    @Test func returnsTheSharedStretchOfTwoBlocks() {
        #expect(overlapWindow(span(780, 960), span(810, 855)) == OverlapWindow(startMinute: 810, endMinute: 855, minutes: 45))
    }

    @Test func isSymmetricAndHandlesAPartialOverlap() {
        #expect(overlapWindow(span(600, 720), span(660, 780)) == overlapWindow(span(660, 780), span(600, 720)))
        #expect(overlapWindow(span(600, 720), span(660, 780))?.minutes == 60)
    }

    @Test func isNilWhenBlocksOnlyTouchOrMiss() {
        #expect(overlapWindow(span(600, 660), span(660, 720)) == nil)
        #expect(overlapWindow(span(600, 660), span(700, 720)) == nil)
    }
}

struct MergeSpansTests {
    @Test func foldsOverlappingAndTouchingStretchesIntoOne() {
        #expect(mergeSpans([span(840, 900), span(570, 585), span(810, 855), span(900, 930)]) == [
            span(570, 585),
            span(810, 930),
        ])
    }

    @Test func isEmptyForNothing() {
        #expect(mergeSpans([]) == [])
    }
}
