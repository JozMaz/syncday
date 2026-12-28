import Testing
@testable import SyncdayCore

struct DaySwipeTests {
    @Test func swipingLeftPastAThirdGoesToTheNextDay() {
        #expect(daySwipeStep(translation: -140, velocity: 0, width: 390) == 1)
        #expect(daySwipeStep(translation: 140, velocity: 0, width: 390) == -1)
    }

    @Test func aShortSlowDragSettlesBack() {
        #expect(daySwipeStep(translation: -100, velocity: -200, width: 390) == 0)
        #expect(daySwipeStep(translation: 0, velocity: 0, width: 390) == 0)
    }

    @Test func aQuickFlickCountsWithoutALongDrag() {
        #expect(daySwipeStep(translation: -40, velocity: -900, width: 390) == 1)
        #expect(daySwipeStep(translation: 40, velocity: 900, width: 390) == -1)
    }

    @Test func aFastFlickRecognisedLateStillCounts() {
        // Measured on an iPhone 13: a flick this fast is recognised when it has nearly finished.
        #expect(daySwipeStep(translation: -10, velocity: -2417, width: 390) == 1)
        #expect(daySwipeStep(translation: 0, velocity: 2400, width: 390) == -1)
    }

    @Test func jitterAgainstAFlickDoesNotCancelIt() {
        #expect(daySwipeStep(translation: 6, velocity: -1200, width: 390) == 1)
    }

    @Test func flickingBackCancelsEvenALongDrag() {
        #expect(daySwipeStep(translation: -300, velocity: 700, width: 390) == 0)
        #expect(daySwipeStep(translation: 300, velocity: -700, width: 390) == 0)
    }

    @Test func nothingHappensBeforeTheWidthIsKnown() {
        #expect(daySwipeStep(translation: -300, velocity: -900, width: 0) == 0)
    }

    @Test func onlyAMostlySidewaysPanBecomesASwipe() {
        #expect(startsDaySwipe(dx: 300, dy: 40))
        #expect(startsDaySwipe(dx: -300, dy: -100))
        #expect(!startsDaySwipe(dx: 100, dy: 90))
        #expect(!startsDaySwipe(dx: 20, dy: 400))
        #expect(!startsDaySwipe(dx: 0, dy: 0))
    }
}
