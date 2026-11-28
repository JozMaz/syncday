package com.josh.syncday.ui.planning

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowRight
import androidx.compose.material.icons.rounded.AddCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.domain.Activity
import com.josh.syncday.core.planning.GapSuggestion
import com.josh.syncday.core.planning.suggestForGap
import com.josh.syncday.core.recurrence.DateRange
import com.josh.syncday.core.recurrence.expandRules
import com.josh.syncday.core.time.formatRange
import com.josh.syncday.core.timeline.Gap
import com.josh.syncday.data.repo.EventDraft
import com.josh.syncday.ui.main.Nav
import com.josh.syncday.ui.theme.Syncday
import com.josh.syncday.ui.theme.symbolIcon
import kotlinx.coroutines.launch
import java.time.LocalDate

/** Four weeks is long enough to see a habit and short enough to forget an old one. */
private const val HISTORY_DAYS = 28L

/** What usually fits a free stretch, one tap from being planned. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FillGapScreen(container: AppContainer, nav: Nav, date: LocalDate, startMinute: Int, endMinute: Int, groupId: String?) {
    val scope = rememberCoroutineScope()
    val haptics = LocalHapticFeedback.current
    val schedule by container.queries.schedule.collectAsState()
    var picked by remember { mutableStateOf<GapSuggestion?>(null) }
    val personal = schedule?.activities?.values.orEmpty().filter { !it.isArchived && !it.isDeleted && it.groupId == null }.sortedBy { it.sortOrder }
    val suggestions = remember(schedule, date, startMinute, endMinute) {
        val data = schedule ?: return@remember emptyList()
        val history = expandRules(data.rules, data.overrides, DateRange(date.minusDays(HISTORY_DAYS), date.minusDays(1)))
        suggestForGap(Gap(startMinute, endMinute), personal, history, limit = 4)
    }
    val byId = personal.associateBy { it.id }

    fun pick(suggestion: GapSuggestion) {
        if (picked != null) return
        picked = suggestion
        haptics.performHapticFeedback(HapticFeedbackType.Confirm)
        scope.launch {
            runCatching {
                container.events.create(EventDraft(activityId = suggestion.activityId, startMinute = suggestion.startMinute, durationMin = suggestion.durationMin, startDate = date, groupId = groupId))
            }.onSuccess { nav.back() }.onFailure { picked = null }
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(stringResource(R.string.fill_the_gap)) },
                navigationIcon = { IconButton(onClick = { nav.back() }) { Icon(Icons.Rounded.Close, stringResource(R.string.close)) } },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background),
            )
        },
    ) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Text(stringResource(R.string.free_fits, formatRange(startMinute, endMinute)), color = Syncday.colors.neutrals.textSecondary, modifier = Modifier.padding(bottom = 6.dp))
            suggestions.forEach { suggestion ->
                byId[suggestion.activityId]?.let { activity -> SuggestionCard(suggestion, activity, enabled = picked == null) { pick(suggestion) } }
            }
            Surface(
                onClick = { nav.back(); nav.newEvent(date, startMinute, groupId = groupId) },
                shape = RoundedCornerShape(14.dp), color = MaterialTheme.colorScheme.surfaceContainerLowest, modifier = Modifier.fillMaxWidth().padding(top = 6.dp),
            ) {
                Row(Modifier.padding(horizontal = 16.dp, vertical = 14.dp), verticalAlignment = Alignment.CenterVertically) {
                    Text(stringResource(R.string.something_else_more), modifier = Modifier.weight(1f))
                    Icon(Icons.AutoMirrored.Rounded.KeyboardArrowRight, null, tint = Syncday.colors.neutrals.textTertiary)
                }
            }
        }
    }
}

@Composable
private fun SuggestionCard(suggestion: GapSuggestion, activity: Activity, enabled: Boolean, onPick: () -> Unit) {
    val ramp = Syncday.colors.ramp(activity.color)
    val range = formatRange(suggestion.startMinute, suggestion.startMinute + suggestion.durationMin)
    val detail = if (suggestion.timesAround > 0) "$range · " + stringResource(R.string.often_now) else range
    Surface(onClick = onPick, enabled = enabled, shape = RoundedCornerShape(18.dp), color = ramp.soft, modifier = Modifier.fillMaxWidth().border(1.dp, ramp.border, RoundedCornerShape(18.dp))) {
        Row(Modifier.padding(16.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Box(Modifier.size(40.dp).background(ramp.base, CircleShape), contentAlignment = Alignment.Center) {
                Icon(symbolIcon(activity.symbol), null, tint = ramp.onBase, modifier = Modifier.size(20.dp))
            }
            Column(Modifier.weight(1f)) {
                Text(activity.name, style = MaterialTheme.typography.titleSmall)
                Text(detail, style = MaterialTheme.typography.bodySmall, color = Syncday.colors.neutrals.textSecondary)
            }
            Icon(Icons.Rounded.AddCircle, null, tint = ramp.base, modifier = Modifier.size(26.dp))
        }
    }
}
