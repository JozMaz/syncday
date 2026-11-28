package com.josh.syncday.ui.focus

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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Pause
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.SkipNext
import androidx.compose.material.icons.rounded.Stop
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledIconButton
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.app.RunningFocus
import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.core.focus.FocusConfig
import com.josh.syncday.core.focus.FocusPhase
import com.josh.syncday.core.focus.FocusState
import com.josh.syncday.core.focus.formatClock
import com.josh.syncday.core.time.formatMinutes
import com.josh.syncday.core.time.today
import com.josh.syncday.data.db.Tables
import com.josh.syncday.data.db.stamp
import com.josh.syncday.ui.components.Ring
import com.josh.syncday.ui.components.SymbolTile
import com.josh.syncday.ui.main.Nav
import com.josh.syncday.ui.theme.MonoDigits
import com.josh.syncday.ui.theme.Syncday
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.ZoneId

/** A focus timer: rounds with breaks, or one stretch with none. Free for everyone. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FocusScreen(container: AppContainer, nav: Nav, ruleId: String?, activityId: String?, title: String?, endsAt: Long) {
    val running by container.prefs.focus.collectAsState()
    var activity by remember { mutableStateOf<com.josh.syncday.core.domain.Activity?>(null) }
    LaunchedEffect(activityId) { activity = activityId?.let { container.store.get(Tables.activities, it) } }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(stringResource(R.string.focus)) },
                navigationIcon = { IconButton(onClick = { nav.back() }) { Icon(Icons.Rounded.Close, stringResource(R.string.close)) } },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background),
            )
        },
    ) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(24.dp), horizontalAlignment = Alignment.CenterHorizontally) {
            val session = running
            if (session == null) FocusStart(container, activity, ruleId, activityId, title, endsAt)
            else RunningTimer(container, session)
        }
    }
}

@Composable
private fun RunningTimer(container: AppContainer, session: RunningFocus) {
    var now by remember { mutableLongStateOf(System.currentTimeMillis()) }
    LaunchedEffect(session) {
        while (true) {
            now = System.currentTimeMillis()
            val advanced = session.state.advanced(now)
            if (advanced.isFinished(now)) {
                finish(container, session, now)
                break
            }
            if (advanced != session.state) {
                container.prefs.setFocus(session.copy(state = advanced))
                break
            }
            delay(250)
        }
    }
    val state = session.state.advanced(now)
    val step = state.currentStep
    val onBreak = step.phase != FocusPhase.Focus
    val ramp = Syncday.colors.ramp(if (onBreak) ColorKey.mint else ColorKey.coral)
    val remaining = state.remaining(now)
    val progress = 1f - remaining.toFloat() / step.lengthMillis.coerceAtLeast(1)
    val label = when {
        state.isPaused -> stringResource(R.string.paused)
        step.phase == FocusPhase.Break -> stringResource(R.string.short_break)
        step.phase == FocusPhase.LongBreak -> stringResource(R.string.long_break)
        state.config.isContinuous -> stringResource(R.string.no_breaks)
        else -> stringResource(R.string.round_of, step.round, state.config.rounds)
    }
    Spacer(Modifier.height(24.dp))
    Text(session.title ?: stringResource(R.string.focus), style = MaterialTheme.typography.titleLarge)
    Spacer(Modifier.height(24.dp))
    Ring(progress, ramp.base, ramp.soft, Modifier.size(260.dp), thickness = 18.dp) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(formatClock(remaining), fontSize = 54.sp, fontWeight = FontWeight.Bold, style = MonoDigits)
            Text(label.uppercase(), style = MaterialTheme.typography.labelLarge, color = ramp.text)
        }
    }
    Spacer(Modifier.height(32.dp))
    Row(horizontalArrangement = Arrangement.spacedBy(20.dp), verticalAlignment = Alignment.CenterVertically) {
        FilledTonalIconButton(onClick = { finish(container, session, System.currentTimeMillis()) }, modifier = Modifier.size(60.dp)) { Icon(Icons.Rounded.Stop, stringResource(R.string.stop)) }
        FilledIconButton(
            onClick = {
                val time = System.currentTimeMillis()
                container.prefs.setFocus(session.copy(state = if (state.isPaused) state.resumed(time) else state.paused(time)))
            },
            modifier = Modifier.size(76.dp),
            colors = IconButtonDefaults.filledIconButtonColors(containerColor = ramp.base, contentColor = ramp.onBase),
        ) { Icon(if (state.isPaused) Icons.Rounded.PlayArrow else Icons.Rounded.Pause, stringResource(if (state.isPaused) R.string.resume else R.string.pause), Modifier.size(36.dp)) }
        FilledTonalIconButton(onClick = { container.prefs.setFocus(session.copy(state = state.skipped(System.currentTimeMillis()))) }, modifier = Modifier.size(60.dp)) { Icon(Icons.Rounded.SkipNext, stringResource(R.string.skip)) }
    }
}

/** Ends the session and keeps a record of the minutes spent focusing. */
private fun finish(container: AppContainer, session: RunningFocus, now: Long) {
    val minutes = session.state.focusedMinutes(now)
    container.prefs.setFocus(null)
    container.scope.launch {
        container.focus.record(session.activityId, session.ruleId, today(), stamp(Instant.ofEpochMilli(session.state.startedAt)), minutes)
    }
}
