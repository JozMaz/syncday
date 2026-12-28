package com.josh.syncday.ui.today

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.TouchInjectionScope
import androidx.compose.ui.test.getBoundsInRoot
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onAllNodesWithTag
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.swipe
import androidx.compose.ui.test.swipeLeft
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.test.ext.junit.runners.AndroidJUnit4
import androidx.test.platform.app.InstrumentationRegistry
import com.josh.syncday.R
import com.josh.syncday.ui.components.overflows
import com.josh.syncday.ui.components.sidewaysScroll
import com.josh.syncday.ui.theme.SyncdayTheme
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import java.time.LocalDate
import kotlin.math.abs

/**
 * The day swipe on a list built like Today's: the real week strip on top,
 * rows that open when tapped, and the gesture on the list around them. Touches
 * are injected with their own timestamps, so a flick has the speed it says.
 */
@RunWith(AndroidJUnit4::class)
class DaySwipeTest {
    @get:Rule val rule = createComposeRule()
    private val monday = LocalDate.of(2026, 12, 28)
    private var date by mutableStateOf(monday)
    private var opened = 0
    private lateinit var slide: DaySlide

    private fun show(rows: Int = 30) {
        rule.setContent {
            SyncdayTheme {
                val slide = rememberDaySlide(date) { date = it }.also { slide = it }
                LazyColumn(Modifier.fillMaxSize().daySwiping(slide).testTag("day")) {
                    item("week") { WeekStrip(date, monday, { date = it }, Modifier.testTag("week")) }
                    item("fits") { Chips(3, "fits", lazy = false) }
                    item("fitsLazy") { Chips(3, "fitsLazy", lazy = true) }
                    item("overflows") { Chips(30, "overflows", lazy = false) }
                    item("overflowsLazy") { Chips(30, "overflowsLazy", lazy = true) }
                    items(rows, key = { it }) { row ->
                        Text("Row $row", Modifier.slidesWithDay(slide).fillMaxWidth().height(72.dp).clickable { opened++ }.testTag("row$row"))
                    }
                }
            }
        }
    }

    /** A sideways row like the habits or the all-day events, as a plain or a lazy row. */
    @Composable
    private fun Chips(count: Int, tag: String, lazy: Boolean) {
        val chip = @Composable { index: Int -> Text("$tag $index", Modifier.width(80.dp).height(40.dp).testTag("$tag$index")) }
        if (lazy) {
            val state = rememberLazyListState()
            LazyRow(Modifier.fillMaxWidth().testTag(tag), state = state, userScrollEnabled = state.overflows) { items(count) { chip(it) } }
        } else {
            Row(Modifier.fillMaxWidth().sidewaysScroll().testTag(tag)) { repeat(count) { chip(it) } }
        }
    }

    private fun day(offset: Long) = monday.plusDays(offset)

    /** A straight drag across the rows at a steady speed, in dp and dp per second. */
    private fun swipeAcross(distance: Dp, speed: Float, height: Float = 0.6f) = rule.onNodeWithTag("day").performTouchInput {
        val start = Offset(centerX + distance.toPx() / 2, this.height * height)
        swipe(start, start - Offset(distance.toPx(), 0f), (abs(distance.value) / speed * 1000).toLong().coerceAtLeast(1))
    }

    private fun TouchInjectionScope.drag(dx: Dp, steps: Int, stepMillis: Long) {
        repeat(steps) {
            moveBy(Offset(dx.toPx() / steps, 0f))
            advanceEventTime(stepMillis)
        }
    }

    /** Where a node sits, unclipped: the list clips a row pulled past its edge. */
    private fun leftOf(tag: String) = with(rule.density) { rule.onNodeWithTag(tag).fetchSemanticsNode().positionInRoot.x.toDp() }

    @Test fun aShortFlickAtAnySpeedMovesOn() {
        show()
        for ((index, speed) in listOf(2500f, 1500f, 900f).withIndex()) {
            swipeAcross(80.dp, speed)
            rule.waitForIdle()
            assertEquals("a flick at $speed dp/s", day(index + 1L), date)
        }
    }

    @Test fun swipingSidewaysStepsThroughDays() {
        show()
        swipeAcross(240.dp, 300f)
        rule.waitForIdle()
        assertEquals(day(1), date)
        swipeAcross(240.dp, 300f)
        rule.waitForIdle()
        assertEquals(day(2), date)
        swipeAcross((-240).dp, 300f)
        rule.waitForIdle()
        assertEquals(day(1), date)
        assertEquals(0.dp, leftOf("row1"))
    }

    @Test fun aShortSlowDragSettlesBack() {
        show()
        swipeAcross(40.dp, 60f)
        rule.waitForIdle()
        assertEquals(monday, date)
        assertEquals(0.dp, leftOf("row1"))
    }

    @Test fun theDayFollowsTheFingerWhileTheWeekStaysPut() {
        show()
        val week = leftOf("week")
        rule.onNodeWithTag("day").performTouchInput {
            down(Offset(width * 0.8f, height * 0.6f))
            drag((-100).dp, steps = 10, stepMillis = 30)
        }
        rule.waitForIdle()
        assertTrue("the row moved with the finger: ${leftOf("row1")}", leftOf("row1") < (-80).dp)
        assertEquals(week, leftOf("week"))
        rule.onNodeWithTag("day").performTouchInput { up() }
        rule.waitForIdle()
        assertEquals(monday, date)
    }

    @Test fun holdingHalfwayThenLettingGoMovesOn() {
        show()
        rule.onNodeWithTag("day").performTouchInput {
            down(Offset(width * 0.9f, height * 0.6f))
            drag((-150).dp, steps = 15, stepMillis = 30)
            advanceEventTime(500)
            up()
        }
        rule.waitForIdle()
        assertEquals(day(1), date)
    }

    @Test fun flickingBackCancelsALongDrag() {
        show()
        rule.onNodeWithTag("day").performTouchInput {
            down(Offset(width * 0.9f, height * 0.6f))
            drag((-200).dp, steps = 20, stepMillis = 30)
            drag(40.dp, steps = 3, stepMillis = 8)
            up()
        }
        rule.waitForIdle()
        assertEquals(monday, date)
    }

    @Test fun scrollingStaysAScrollEvenSlightlyAslant() {
        show()
        val top = rule.onNodeWithTag("row4").getBoundsInRoot().top
        rule.onNodeWithTag("day").performTouchInput {
            val start = Offset(centerX, height * 0.8f)
            swipe(start, start + Offset(30.dp.toPx(), -300.dp.toPx()), 1500)
        }
        rule.waitForIdle()
        assertEquals(monday, date)
        assertTrue("the list scrolled", rule.onNodeWithTag("row4").getBoundsInRoot().top < top - 200.dp)
    }

    @Test fun theWeekStripStillPagesWholeWeeks() {
        show()
        rule.onNodeWithTag("week").performTouchInput { swipeLeft(durationMillis = 200) }
        rule.waitForIdle()
        assertEquals(day(7), date)
    }

    @Test fun tappingADayInTheWeekStillPicksIt() {
        show()
        rule.onNodeWithText("30").performClick()
        rule.waitForIdle()
        assertEquals(day(2), date)
    }

    @Test fun aSwipeThatStartsOnARowDoesNotOpenIt() {
        show()
        swipeAcross(200.dp, 600f)
        rule.waitForIdle()
        assertEquals(day(1), date)
        assertEquals(0, opened)
        rule.onNodeWithTag("row2").performClick()
        assertEquals(1, opened)
    }

    @Test fun anEmptyDaySwipesFromItsBlankSpace() {
        show(rows = 1)
        swipeAcross(200.dp, 600f, height = 0.85f)
        rule.waitForIdle()
        assertEquals(day(1), date)
    }

    @Test fun aSidewaysRowThatFitsStillSwipesTheDay() {
        show()
        for ((index, tag) in listOf("fits", "fitsLazy").withIndex()) {
            rule.onNodeWithTag(tag).performTouchInput { swipe(Offset(width * 0.9f, centerY), Offset(width * 0.3f, centerY), 300) }
            rule.waitForIdle()
            assertEquals("across $tag", day(index + 1L), date)
        }
    }

    @Test fun aSidewaysRowThatOverflowsKeepsItsOwnDrag() {
        show()
        for (tag in listOf("overflows", "overflowsLazy")) {
            rule.onNodeWithTag(tag).performTouchInput { swipe(Offset(width * 0.9f, centerY), Offset(width * 0.3f, centerY), 300) }
            rule.waitForIdle()
            assertEquals("across $tag", monday, date)
            assertTrue("$tag scrolled", rule.onAllNodesWithTag("${tag}0").fetchSemanticsNodes().isEmpty() || leftOf("${tag}0") < (-100).dp)
        }
    }

    @Test fun aDragCaughtWhileTheDayArrivesStillEndsFullyShown() {
        show()
        rule.mainClock.autoAdvance = false
        rule.runOnIdle { date = day(1) }
        rule.mainClock.advanceTimeBy(80)
        rule.runOnIdle {
            assertTrue("the day is still fading in", slide.alpha < 1f)
            slide.follow(-20f)
            slide.settle(-20f, 0f)
        }
        rule.mainClock.autoAdvance = true
        rule.waitForIdle()
        assertEquals(1f, slide.alpha)
        assertEquals(0f, slide.offset)
        assertEquals(day(1), date)
    }

    @Test fun talkBackStepsTheDayFromTheWeek() {
        show()
        val context = InstrumentationRegistry.getInstrumentation().targetContext
        val actions = rule.onNodeWithText("28").fetchSemanticsNode().config[SemanticsActions.CustomActions]
        rule.runOnUiThread { actions.first { it.label == context.getString(R.string.next_day) }.action() }
        rule.waitForIdle()
        assertEquals(day(1), date)
        val again = rule.onNodeWithText("28").fetchSemanticsNode().config[SemanticsActions.CustomActions]
        rule.runOnUiThread { again.first { it.label == context.getString(R.string.previous_day) }.action() }
        rule.waitForIdle()
        assertEquals(monday, date)
    }
}
