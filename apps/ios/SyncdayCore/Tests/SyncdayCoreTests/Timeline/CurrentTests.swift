import Testing
@testable import SyncdayCore

private func at(_ minute: Minutes) -> Moment {
    Moment(date: "2026-08-24", minute: minute)
}

struct FindCurrentSegmentTests {
    let day = makeSegments([(540, 750), (780, 810)])

    @Test func findsTheBlockContainingTheMoment() {
        #expect(findCurrentSegment(day, at(600))?.startMinute == 540)
    }

    @Test func treatsTheEndMinuteAsAlreadyOver() {
        #expect(findCurrentSegment(day, at(750)) == nil)
    }

    @Test func returnsNilInAGap() {
        #expect(findCurrentSegment(day, at(765)) == nil)
    }

    @Test func prefersTheInnermostBlockWhenTwoAreNested() {
        let nested = [
            makeSegment(startMinute: 540, endMinute: 750),
            makeSegment(startMinute: 600, endMinute: 630),
        ]
        #expect(findCurrentSegment(nested, at(610))?.startMinute == 600)
    }

    @Test func resolvesABlockThatStartedOnThePreviousDay() {
        let overnight = [makeSegment(date: "2026-08-23", startMinute: 1320, endMinute: 1440)]
        #expect(findCurrentSegment(overnight, Moment(date: "2026-08-24", minute: -60))?.date == "2026-08-23")
    }
}

struct FindRunningSegmentsTests {
    @Test func listsEverythingUnderWayInnermostFirst() {
        let blocks = [
            makeSegment(key: "work", startMinute: 540, endMinute: 1020),
            makeSegment(key: "call", startMinute: 600, endMinute: 660),
            makeSegment(key: "gym", startMinute: 600, endMinute: 700),
            makeSegment(key: "later", startMinute: 700, endMinute: 760),
        ]
        #expect(findRunningSegments(blocks, at(610)).map(\.key) == ["call", "gym", "work"])
    }

    @Test func bringsAPickedBlockToTheFrontWithItsOwnProgress() {
        let blocks = [
            makeSegment(key: "work", startMinute: 540, endMinute: 1020),
            makeSegment(key: "call", startMinute: 600, endMinute: 660),
        ]
        let snapshot = buildNowSnapshot(blocks, at(630))
        #expect(snapshot.current?.key == "call")

        let focused = snapshot.focused(on: blocks[0], at: at(630))
        #expect(focused.current?.key == "work")
        #expect(focused.running.map(\.key) == ["work", "call"])
        #expect(focused.remainingMin == 390)
        #expect(focused.progress == 0.1875)
    }
}

struct FindNextSegmentTests {
    let day = makeSegments([(540, 750), (780, 810)])

    @Test func picksTheEarliestBlockStillAhead() {
        #expect(findNextSegment(day, at(600))?.startMinute == 780)
    }

    @Test func returnsNilOnceTheDayIsDone() {
        #expect(findNextSegment(day, at(900)) == nil)
    }

    @Test func looksIntoTheFollowingDay() {
        let tomorrow = [makeSegment(date: "2026-08-25", startMinute: 420, endMinute: 480)]
        #expect(findNextSegment(tomorrow, at(1400))?.date == "2026-08-25")
    }
}

struct SegmentProgressTests {
    let segment = makeSegment(startMinute: 540, endMinute: 600)

    @Test func reportsFractionalCompletion() {
        #expect(abs(segmentProgress(segment, at(570)) - 0.5) < 0.005)
    }

    @Test func clampsOutsideTheBlock() {
        #expect(segmentProgress(segment, at(300)) == 0)
        #expect(segmentProgress(segment, at(900)) == 1)
    }
}

struct BuildNowSnapshotTests {
    @Test func summarisesWhatIsHappeningAndWhatComesNext() {
        let day = makeSegments([(540, 750), (780, 810)])
        let snapshot = buildNowSnapshot(day, at(708))

        #expect(snapshot.current?.startMinute == 540)
        #expect(snapshot.next?.startMinute == 780)
        #expect(snapshot.remainingMin == 42)
        #expect(snapshot.untilNextMin == 72)
        #expect(abs(snapshot.progress - 0.8) < 0.005)
    }

    @Test func degradesCleanlyOnAnEmptyDay() {
        #expect(buildNowSnapshot([], at(600)) == NowSnapshot(
            current: nil, next: nil, progress: 0, remainingMin: 0, untilNextMin: nil
        ))
    }
}
