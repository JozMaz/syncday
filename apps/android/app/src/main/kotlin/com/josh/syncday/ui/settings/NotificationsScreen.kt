package com.josh.syncday.ui.settings

import android.content.Intent
import android.provider.Settings
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.NotificationsOff
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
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
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import androidx.core.app.NotificationManagerCompat
import androidx.lifecycle.compose.LifecycleResumeEffect
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.domain.UserSettings
import com.josh.syncday.core.plan.PremiumFeature
import com.josh.syncday.core.plan.isFeatureAllowed
import com.josh.syncday.core.time.Minutes
import com.josh.syncday.core.time.formatMinutes
import com.josh.syncday.ui.components.ProBadge
import com.josh.syncday.ui.components.SyncdayCard
import com.josh.syncday.ui.event.TimeDialog
import com.josh.syncday.ui.habits.ProDialog
import com.josh.syncday.ui.main.Nav
import com.josh.syncday.ui.root.LocalNotificationAsk
import com.josh.syncday.ui.theme.Syncday
import kotlinx.coroutines.launch

private const val BRIEFING_DEFAULT: Minutes = 450
private const val REVIEW_DEFAULT: Minutes = 1260

private enum class Picking { Briefing, Review, QuietFrom, QuietTo }

/**
 * The morning nudge on an empty day, the daily recap (a Pro feature) and hours
 * with no reminders at all; plus where to turn notifications back on.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun NotificationsScreen(container: AppContainer, nav: Nav) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val ask = LocalNotificationAsk.current
    val account by container.session.account.collectAsState()
    val rows by container.queries.settings.collectAsState()
    val nudgeOn by container.nudges.isOn.collectAsState()
    val viewer = account ?: return
    val settings = rows.firstOrNull { it.id == viewer.id }
    var picking by remember { mutableStateOf<Picking?>(null) }
    var locked by remember { mutableStateOf(false) }
    var enabled by remember { mutableStateOf(true) }
    LifecycleResumeEffect(Unit) {
        enabled = NotificationManagerCompat.from(context).areNotificationsEnabled()
        onPauseOrDispose { }
    }
    val pro = isFeatureAllowed(viewer.plan, PremiumFeature.SmartPlanning)
    fun update(change: (UserSettings) -> UserSettings) = scope.launch { container.settings.update(viewer.id, change) }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(stringResource(R.string.notifications)) },
                navigationIcon = { IconButton(onClick = { nav.back() }) { Icon(Icons.AutoMirrored.Rounded.ArrowBack, stringResource(R.string.back)) } },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background),
            )
        },
    ) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            if (!enabled) NotificationsOff {
                context.startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName))
            }
            RowGroup {
                SwitchRow(stringResource(R.string.morning_nudge), nudgeOn, stringResource(R.string.morning_nudge_hint)) { on ->
                    if (on) ask.ask()
                    container.nudges.setOn(on)
                }
            }
            RowGroup {
                Custom {
                    Row(Modifier.fillMaxWidth().padding(start = 16.dp, end = 16.dp, top = 14.dp, bottom = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                        Text(stringResource(R.string.daily_recap), style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                        if (!pro) ProBadge()
                    }
                }
                OptionalTime(stringResource(R.string.morning_briefing), settings?.briefingMinute, pro, { locked = true }, { picking = Picking.Briefing }) { on ->
                    if (on) ask.ask()
                    update { it.copy(briefingMinute = if (on) BRIEFING_DEFAULT else null) }
                }
                OptionalTime(stringResource(R.string.evening_review), settings?.reviewMinute, pro, { locked = true }, { picking = Picking.Review }) { on ->
                    if (on) ask.ask()
                    update { it.copy(reviewMinute = if (on) REVIEW_DEFAULT else null) }
                }
            }
            Text(
                stringResource(R.string.recap_hint), style = MaterialTheme.typography.bodySmall, color = Syncday.colors.neutrals.textSecondary,
                modifier = Modifier.padding(horizontal = 4.dp),
            )
            RowGroup {
                SwitchRow(stringResource(R.string.quiet_hours), settings?.quietHoursEnabled == true, stringResource(R.string.quiet_hours_hint)) { on ->
                    update { it.copy(quietHoursEnabled = on) }
                }
                if (settings?.quietHoursEnabled == true) {
                    LinkRow(stringResource(R.string.from_), value = formatMinutes(settings.quietHoursFrom), chevron = false, onClick = { picking = Picking.QuietFrom })
                    LinkRow(stringResource(R.string.until), value = formatMinutes(settings.quietHoursTo), chevron = false, onClick = { picking = Picking.QuietTo })
                }
            }
        }
    }
    picking?.let { which ->
        val current = when (which) {
            Picking.Briefing -> settings?.briefingMinute ?: BRIEFING_DEFAULT
            Picking.Review -> settings?.reviewMinute ?: REVIEW_DEFAULT
            Picking.QuietFrom -> settings?.quietHoursFrom ?: 1320
            Picking.QuietTo -> settings?.quietHoursTo ?: 480
        }
        TimeDialog(current, { minute ->
            update {
                when (which) {
                    Picking.Briefing -> it.copy(briefingMinute = minute)
                    Picking.Review -> it.copy(reviewMinute = minute)
                    Picking.QuietFrom -> it.copy(quietHoursFrom = minute)
                    Picking.QuietTo -> it.copy(quietHoursTo = minute)
                }
            }
            picking = null
        }) { picking = null }
    }
    if (locked) ProDialog(stringResource(R.string.recap_pro)) { locked = false }
}

/** A switch for something that happens at a time of day, and the time once it is on. Off is stored as no time at all. */
@Composable
private fun RowGroupScope.OptionalTime(title: String, minute: Minutes?, allowed: Boolean, onLocked: () -> Unit, onPick: () -> Unit, onToggle: (Boolean) -> Unit) {
    SwitchRow(title, minute != null && allowed) { on -> if (allowed) onToggle(on) else onLocked() }
    if (minute != null && allowed) LinkRow(stringResource(R.string.at_), value = formatMinutes(minute), chevron = false, onClick = onPick)
}

/** Reminders cannot show while the phone blocks them; this says so and opens the switch. */
@Composable
private fun NotificationsOff(onOpen: () -> Unit) {
    val accent = Syncday.colors.accent
    SyncdayCard(Modifier.fillMaxWidth(), color = accent.soft) {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                Icon(Icons.Rounded.NotificationsOff, null, tint = accent.text)
                Text(stringResource(R.string.notifications_off), style = MaterialTheme.typography.titleSmall, color = accent.text)
            }
            Text(stringResource(R.string.notifications_off_body), style = MaterialTheme.typography.bodyMedium)
            FilledTonalButton(onClick = onOpen) { Text(stringResource(R.string.open_settings)) }
        }
    }
}
