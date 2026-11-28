package com.josh.syncday.ui.insights

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.LargeTopAppBar
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.core.domain.MarkOutcome
import com.josh.syncday.core.domain.markOf
import com.josh.syncday.core.recurrence.DateRange
import com.josh.syncday.core.recurrence.expandRules
import com.josh.syncday.core.time.datesThrough
import com.josh.syncday.core.time.startOfWeek
import com.josh.syncday.core.timeline.segmentsForDay
import com.josh.syncday.ui.components.ProgressBar
import com.josh.syncday.ui.components.SectionLabel
import com.josh.syncday.ui.components.SymbolTile
import com.josh.syncday.ui.components.SyncdayCard
import com.josh.syncday.ui.components.Ring
import com.josh.syncday.ui.duration
import com.josh.syncday.ui.main.Nav
import com.josh.syncday.ui.theme.Syncday
import java.time.LocalDate

private enum class Period(val label: Int) { Day(R.string.day), Week(R.string.week), Month(R.string.month) }

private fun range(period: Period, today: LocalDate): DateRange = when (period) {
    Period.Day -> DateRange(today, today)
    Period.Week -> today.startOfWeek(1).let { DateRange(it, it.plusDays(6)) }
    Period.Month -> DateRange(today.withDayOfMonth(1), today.withDayOfMonth(today.lengthOfMonth()))
}

/** Where the time goes: planned hours by activity, and how much of it got done. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun InsightsScreen(container: AppContainer, @Suppress("UNUSED_PARAMETER") nav: Nav) {
    val schedule by container.queries.schedule.collectAsState()
    val sessions by container.queries.focusSessions.collectAsState()
    val moment by container.clock.moment.collectAsState()
    var period by rememberSaveable { mutableStateOf(Period.Week) }
    val bar = TopAppBarDefaults.exitUntilCollapsedScrollBehavior()

    Scaffold(
        modifier = Modifier.nestedScroll(bar.nestedScrollConnection),
        topBar = {
            LargeTopAppBar(
                title = { Text(stringResource(R.string.insights)) }, scrollBehavior = bar,
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background, scrolledContainerColor = MaterialTheme.colorScheme.surfaceContainer),
            )
        },
    ) { padding ->
        val data = schedule ?: return@Scaffold
        val span = range(period, moment.date)
        val summary = remember(data, period, moment.date) {
            val occurrences = expandRules(data.rules, data.overrides, span)
            val segments = span.from.datesThrough(span.to).flatMap { segmentsForDay(occurrences, it) }.filter { it.occurrenceDate >= span.from }
            val byActivity = segments.groupBy { it.activityId }.mapValues { (_, list) -> list.sumOf { it.endMinute - it.startMinute } }
                .entries.sortedByDescending { it.value }
            val settled = occurrences.filter { it.date <= moment.date }
            val done = settled.count { data.marks.markOf(it.ruleId, it.date) == MarkOutcome.done }
            val missed = settled.count { data.marks.markOf(it.ruleId, it.date) == MarkOutcome.skipped }
            Triple(byActivity, done, done + missed)
        }
        val (byActivity, done, judged) = summary
        val total = byActivity.sumOf { it.value }
        val days = span.from.datesThrough(span.to).size
        val focusMinutes = sessions.filter { it.date >= span.from && it.date <= span.to }.sumOf { it.minutes }

        Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(top = padding.calculateTopPadding()).padding(horizontal = 16.dp)) {
            SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
                Period.entries.forEachIndexed { index, option ->
                    SegmentedButton(selected = period == option, onClick = { period = option }, shape = SegmentedButtonDefaults.itemShape(index, Period.entries.size)) { Text(stringResource(option.label)) }
                }
            }
            SectionLabel(stringResource(R.string.review), Modifier.padding(start = 0.dp))
            SyncdayCard(Modifier.fillMaxWidth()) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    val rate = if (judged == 0) 0f else done.toFloat() / judged
                    val accent = Syncday.colors.accent
                    Ring(rate, accent.base, accent.soft, Modifier.size(84.dp), thickness = 10.dp) {
                        Text("${(rate * 100).toInt()}%", style = MaterialTheme.typography.titleMedium)
                    }
                    Column(Modifier.padding(start = 16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(stringResource(R.string.done_of, done, judged), style = MaterialTheme.typography.titleMedium)
                        if (focusMinutes > 0) Text(stringResource(R.string.focused, duration(focusMinutes)), color = Syncday.colors.neutrals.textSecondary)
                    }
                }
            }
            SectionLabel(stringResource(R.string.planned_time), Modifier.padding(start = 0.dp))
            SyncdayCard(Modifier.fillMaxWidth()) {
                Column {
                    Text(duration(total), style = MaterialTheme.typography.headlineMedium)
                    if (days > 1) Text(stringResource(R.string.per_day, duration(total / days)), color = Syncday.colors.neutrals.textSecondary)
                }
            }
            SectionLabel(stringResource(R.string.by_activity), Modifier.padding(start = 0.dp))
            SyncdayCard(Modifier.fillMaxWidth()) {
                Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                    if (byActivity.isEmpty()) Text(stringResource(R.string.nothing_in_period), color = Syncday.colors.neutrals.textSecondary)
                    byActivity.forEach { (activityId, minutes) ->
                        val activity = data.activity(activityId)
                        val ramp = Syncday.colors.ramp(activity?.color ?: ColorKey.graphite)
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            SymbolTile(activity?.symbol, activity?.color ?: ColorKey.graphite, size = 32.dp)
                            Column(Modifier.padding(start = 12.dp).weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Row {
                                    Text(activity?.name ?: "", style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
                                    Text(duration(minutes), style = MaterialTheme.typography.bodyMedium, color = Syncday.colors.neutrals.textSecondary)
                                }
                                ProgressBar(if (total == 0) 0f else minutes.toFloat() / total, ramp.base, ramp.soft, height = 6.dp)
                            }
                        }
                    }
                }
            }
            Spacer(Modifier.height(32.dp))
        }
    }
}
