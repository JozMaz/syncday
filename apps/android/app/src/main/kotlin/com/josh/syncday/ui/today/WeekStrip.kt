package com.josh.syncday.ui.today

import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.core.time.daysTo
import com.josh.syncday.core.time.startOfWeek
import com.josh.syncday.ui.theme.Syncday
import com.josh.syncday.ui.weekdayLetter
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.drop
import java.time.LocalDate

private const val WEEKS = 1041
private const val CENTER = WEEKS / 2

/**
 * The week around the chosen day, Monday first. Swiping to another week picks
 * the same weekday there; the selection slides between days.
 */
@Composable
fun WeekStrip(date: LocalDate, today: LocalDate, onSelect: (LocalDate) -> Unit, modifier: Modifier = Modifier) {
    val anchor = remember(today) { today.startOfWeek(1) }
    fun pageOf(day: LocalDate) = CENTER + anchor.daysTo(day.startOfWeek(1)) / 7
    val pager = rememberPagerState(initialPage = pageOf(date)) { WEEKS }
    val current by rememberUpdatedState(date)

    LaunchedEffect(date) {
        val page = pageOf(date)
        if (page != pager.currentPage) pager.animateScrollToPage(page)
    }
    LaunchedEffect(pager) {
        snapshotFlow { pager.settledPage }.distinctUntilChanged().drop(1).collect { page ->
            val offset = (page - pageOf(current)) * 7L
            if (offset != 0L) onSelect(current.plusDays(offset))
        }
    }

    HorizontalPager(pager, modifier.fillMaxWidth(), beyondViewportPageCount = 1) { page ->
        val start = anchor.plusWeeks((page - CENTER).toLong())
        Row(Modifier.fillMaxWidth().padding(horizontal = 8.dp), horizontalArrangement = Arrangement.SpaceBetween) {
            for (offset in 0 until 7) {
                val day = start.plusDays(offset.toLong())
                DayCell(day, selected = day == date, isToday = day == today, Modifier.weight(1f).steppingDays(date, onSelect)) { onSelect(day) }
            }
        }
    }
}

/** The day is stepped by swiping, which TalkBack cannot do on the list. */
@Composable
private fun Modifier.steppingDays(date: LocalDate, onSelect: (LocalDate) -> Unit): Modifier {
    val previous = stringResource(R.string.previous_day)
    val next = stringResource(R.string.next_day)
    return semantics {
        customActions = listOf(
            CustomAccessibilityAction(previous) { onSelect(date.minusDays(1)); true },
            CustomAccessibilityAction(next) { onSelect(date.plusDays(1)); true },
        )
    }
}

@Composable
private fun DayCell(day: LocalDate, selected: Boolean, isToday: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val colors = Syncday.colors
    val fill by animateColorAsState(if (selected) colors.accent.base else Color.Transparent, label = "fill")
    Column(modifier.clip(MaterialTheme.shapes.small).clickable(onClick = onClick).padding(vertical = 4.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Text(weekdayLetter(day), style = MaterialTheme.typography.labelSmall, color = colors.neutrals.textTertiary)
        Box(
            Modifier.padding(top = 4.dp).size(36.dp).clip(CircleShape).background(fill)
                .then(if (isToday && !selected) Modifier.border(1.5.dp, colors.accent.base, CircleShape) else Modifier),
            contentAlignment = Alignment.Center,
        ) {
            Text(
                day.dayOfMonth.toString(),
                style = MaterialTheme.typography.titleSmall,
                fontWeight = if (selected || isToday) FontWeight.Bold else FontWeight.Medium,
                color = when {
                    selected -> colors.accent.onBase
                    isToday -> colors.accent.text
                    else -> colors.neutrals.text
                },
            )
        }
    }
}

@Composable
private fun <T> remember(key: Any?, calculation: () -> T): T = androidx.compose.runtime.remember(key, calculation)
