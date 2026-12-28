package com.josh.syncday.core

import com.josh.syncday.core.timeline.daySwipeStep
import com.josh.syncday.core.timeline.startsDaySwipe
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class DaySwipeTest {
    @Test fun swipingLeftPastAThirdGoesToTheNextDay() {
        assertEquals(1, daySwipeStep(translation = -140.0, velocity = 0.0, width = 390.0))
        assertEquals(-1, daySwipeStep(translation = 140.0, velocity = 0.0, width = 390.0))
    }

    @Test fun aShortSlowDragSettlesBack() {
        assertEquals(0, daySwipeStep(translation = -100.0, velocity = -200.0, width = 390.0))
        assertEquals(0, daySwipeStep(translation = 0.0, velocity = 0.0, width = 390.0))
    }

    @Test fun aQuickFlickCountsWithoutALongDrag() {
        assertEquals(1, daySwipeStep(translation = -40.0, velocity = -900.0, width = 390.0))
        assertEquals(-1, daySwipeStep(translation = 40.0, velocity = 900.0, width = 390.0))
    }

    @Test fun aFastFlickRecognisedLateStillCounts() {
        assertEquals(1, daySwipeStep(translation = -10.0, velocity = -2417.0, width = 390.0))
        assertEquals(-1, daySwipeStep(translation = 0.0, velocity = 2400.0, width = 390.0))
    }

    @Test fun jitterAgainstAFlickDoesNotCancelIt() {
        assertEquals(1, daySwipeStep(translation = 6.0, velocity = -1200.0, width = 390.0))
    }

    @Test fun flickingBackCancelsEvenALongDrag() {
        assertEquals(0, daySwipeStep(translation = -300.0, velocity = 700.0, width = 390.0))
        assertEquals(0, daySwipeStep(translation = 300.0, velocity = -700.0, width = 390.0))
    }

    @Test fun nothingHappensBeforeTheWidthIsKnown() {
        assertEquals(0, daySwipeStep(translation = -300.0, velocity = -900.0, width = 0.0))
    }

    @Test fun onlyAMostlySidewaysDragBecomesASwipe() {
        assertTrue(startsDaySwipe(dx = 300.0, dy = 40.0))
        assertTrue(startsDaySwipe(dx = -300.0, dy = -100.0))
        assertFalse(startsDaySwipe(dx = 100.0, dy = 90.0))
        assertFalse(startsDaySwipe(dx = 20.0, dy = 400.0))
        assertFalse(startsDaySwipe(dx = 0.0, dy = 0.0))
    }
}
