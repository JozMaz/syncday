package com.josh.syncday.ui.focus

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.PushPin
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.app.RunningFocus
import com.josh.syncday.core.domain.Activity
import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.core.focus.FocusConfig
import com.josh.syncday.core.focus.FocusState
import com.josh.syncday.core.plan.PremiumFeature
import com.josh.syncday.core.plan.isFeatureAllowed
import com.josh.syncday.core.time.formatMinutes
import com.josh.syncday.ui.components.ProBadge
import com.josh.syncday.ui.components.SectionLabel
import com.josh.syncday.ui.components.Segmented
import com.josh.syncday.ui.components.SyncdayCard
import com.josh.syncday.ui.habits.ProDialog
import com.josh.syncday.ui.links.FilledButton
import com.josh.syncday.ui.root.LocalNotificationAsk
import com.josh.syncday.ui.theme.Syncday
import com.josh.syncday.ui.theme.symbolIcon
import java.time.Instant
import java.time.ZoneId

/** Rounds with breaks from a preset, or one unbroken stretch. */
private val rhythms: List<FocusConfig?> = listOf(FocusConfig.CLASSIC, FocusConfig.DEEP, FocusConfig.SPRINT, null)

/** How long an unbroken stretch runs: to the event's end (0), or a set length. */
private const val UNTIL_END = 0
private val fixedLengths = listOf(30, 60, 90)

/** Shorter than this and running to the event's end is not worth offering. */
private const val MINIMUM_UNTIL_END = 5

/** Choosing a rhythm before the clock starts. */
@Composable
fun FocusStart(container: AppContainer, activity: Activity?, ruleId: String?, activityId: String?, title: String?, endsAt: Long) {
    val context = LocalContext.current
    val ask = LocalNotificationAsk.current
    val account by container.session.account.collectAsState()
    val live = account?.plan?.let { isFeatureAllowed(it, PremiumFeature.LiveActivity) } == true
    val untilMinutes = ((endsAt - System.currentTimeMillis()) / 60_000).toInt()
    val hasEnd = untilMinutes >= MINIMUM_UNTIL_END
    var rhythm by remember { mutableStateOf(rhythms.first()) }
    var length by remember { mutableStateOf(if (hasEnd) UNTIL_END else 60) }
    var upsell by remember { mutableStateOf(false) }
    val lengths = (if (hasEnd) listOf(UNTIL_END) else emptyList()) + fixedLengths
    val endLabel = if (hasEnd) Instant.ofEpochMilli(endsAt).atZone(ZoneId.systemDefault()).toLocalTime().let { formatMinutes(it.hour * 60 + it.minute) } else ""

    Column(Modifier.fillMaxWidth().padding(top = 16.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(24.dp)) {
        Header(activity, title ?: activity?.name ?: stringResource(R.string.focus), live) { upsell = true }
        Column(Modifier.fillMaxWidth()) {
            SectionLabel(stringResource(R.string.rhythm), Modifier.padding(start = 0.dp))
            SyncdayCard(Modifier.fillMaxWidth()) {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Segmented(null, rhythm, rhythms, { it?.let { config -> "${config.focusMin} / ${config.breakMin}" } ?: context.getString(R.string.no_breaks) }) { rhythm = it }
                    AnimatedVisibility(rhythm == null) {
                        Segmented(null, length, lengths, { if (it == UNTIL_END) context.getString(R.string.until_time, endLabel) else context.getString(R.string.minutes_count, it) }) { length = it }
                    }
                }
            }
        }
        FilledButton(stringResource(R.string.start_focusing)) {
            val minutes = if (length == UNTIL_END) untilMinutes else length
            val config = rhythm ?: FocusConfig.continuous(minutes)
            if (live) ask.ask()
            container.prefs.setFocus(RunningFocus(FocusState.start(config, System.currentTimeMillis()), ruleId, activityId, title))
        }
    }
    if (upsell) ProDialog(stringResource(R.string.focus_upsell)) { upsell = false }
}

/** The activity's symbol in a soft disc, its name, and what focus does. */
@Composable
private fun Header(activity: Activity?, title: String, live: Boolean, onUpsell: () -> Unit) {
    val ramp = Syncday.colors.ramp(activity?.color ?: ColorKey.coral)
    val neutrals = Syncday.colors.neutrals
    Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Box(
            Modifier.size(96.dp).shadow(16.dp, CircleShape, ambientColor = ramp.base.copy(alpha = 0.25f), spotColor = ramp.base.copy(alpha = 0.25f))
                .background(ramp.soft, CircleShape).border(1.dp, ramp.border, CircleShape),
            contentAlignment = Alignment.Center,
        ) { Icon(symbolIcon(activity?.symbol ?: "timer"), null, tint = ramp.text, modifier = Modifier.size(42.dp)) }
        Text(title, style = MaterialTheme.typography.headlineSmall, textAlign = TextAlign.Center)
        val intro = stringResource(R.string.focus_intro) + if (live) " " + stringResource(R.string.focus_intro_live) else ""
        Text(intro, color = neutrals.textSecondary, textAlign = TextAlign.Center)
        if (!live) {
            Surface(onClick = onUpsell, shape = RoundedCornerShape(12.dp), color = MaterialTheme.colorScheme.surfaceContainerLowest) {
                Row(Modifier.padding(horizontal = 12.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    Icon(Icons.Rounded.PushPin, null, tint = Syncday.colors.accent.base, modifier = Modifier.size(18.dp))
                    Text(stringResource(R.string.focus_upsell), style = MaterialTheme.typography.labelMedium, modifier = Modifier.weight(1f, fill = false))
                    ProBadge()
                }
            }
        }
    }
}
