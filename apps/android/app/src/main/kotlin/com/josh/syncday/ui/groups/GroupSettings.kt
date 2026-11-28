package com.josh.syncday.ui.groups

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ChevronRight
import androidx.compose.material.icons.rounded.Groups
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.core.auth.TextLimit
import com.josh.syncday.core.groups.EventPolicy
import com.josh.syncday.core.groups.ScheduleGroup
import com.josh.syncday.core.time.Minutes
import com.josh.syncday.core.time.formatMinutes
import com.josh.syncday.ui.components.ProBadge
import com.josh.syncday.ui.components.Section
import com.josh.syncday.ui.components.Segmented
import com.josh.syncday.ui.event.TimeDialog
import com.josh.syncday.ui.theme.MonoDigits
import com.josh.syncday.ui.theme.Syncday

/** The group's name, saved when the field is left or done. Only the owner can change it. */
@Composable
fun NameField(name: String, editable: Boolean, onCommit: (String) -> Unit) {
    var draft by remember(name) { mutableStateOf(name) }
    fun commit() {
        val next = draft.trim()
        if (next.isNotEmpty() && next != name) onCommit(next) else draft = name
    }
    Section(stringResource(R.string.group_settings)) {
        OutlinedTextField(
            draft, { draft = it.take(TextLimit.GROUP_NAME) }, enabled = editable, singleLine = true,
            label = { Text(stringResource(R.string.group_name)) },
            keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Words, imeAction = ImeAction.Done),
            keyboardActions = KeyboardActions(onDone = { commit() }),
            modifier = Modifier.fillMaxWidth().onFocusChanged { if (!it.isFocused && draft != name) commit() },
        )
    }
}

/** Who may add events. Only the owner can move it; everyone else sees the state. */
@Composable
fun PolicyField(policy: EventPolicy, editable: Boolean, onPick: (EventPolicy) -> Unit) {
    var pending by remember { mutableStateOf<EventPolicy?>(null) }
    LaunchedEffect(policy) { pending = null }
    val shown = pending ?: policy
    val options = listOf(EventPolicy.owner, EventPolicy.editors, EventPolicy.everyone)
    val context = LocalContext.current
    Section(stringResource(R.string.who_can_add), footer = stringResource(policySummary(shown))) {
        Segmented(null, shown, options, { context.getString(policyLabel(it)) }) { if (editable && it != shown) { pending = it; onPick(it) } }
    }
}

private fun policySummary(policy: EventPolicy) = when (policy) {
    EventPolicy.owner -> R.string.policy_owner
    EventPolicy.editors -> R.string.policy_editors
    EventPolicy.everyone -> R.string.everyone_can_add
}

private fun policyLabel(policy: EventPolicy) = when (policy) {
    EventPolicy.owner -> R.string.only_me
    EventPolicy.editors -> R.string.chosen_people
    EventPolicy.everyone -> R.string.everyone
}

/**
 * The way into who is free when, the viewer's own busy sharing, and the
 * owner's working hours for the group.
 */
@Composable
fun TeamSection(group: ScheduleGroup, isPro: Boolean, isOwner: Boolean, sharing: Boolean, onTeam: () -> Unit, onShare: (Boolean) -> Unit, onHours: (Minutes?, Minutes?) -> Unit) {
    val neutrals = Syncday.colors.neutrals
    var shareShown by remember { mutableStateOf<Boolean?>(null) }
    LaunchedEffect(sharing) { shareShown = null }
    var picking by remember { mutableStateOf<Boolean?>(null) }
    val hours = group.workFrom != null && group.workTo != null
    Section(stringResource(R.string.team), footer = stringResource(R.string.share_busy_hint)) {
        Row(Modifier.fillMaxWidth().clickable(onClick = onTeam), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Text(stringResource(R.string.team_availability), style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
            if (isPro) Icon(Icons.Rounded.Groups, null, tint = Syncday.colors.accent.base) else ProBadge()
            Icon(Icons.Rounded.ChevronRight, null, tint = neutrals.textTertiary, modifier = Modifier.size(18.dp))
        }
        SwitchLine(stringResource(R.string.share_busy), shareShown ?: sharing) { shareShown = it; onShare(it) }
        if (isOwner) {
            SwitchLine(stringResource(R.string.working_hours), hours) { on -> if (on) onHours(DEFAULT_FROM, DEFAULT_TO) else onHours(null, null) }
            if (hours) {
                TimeLine(stringResource(R.string.from_), group.workFrom ?: DEFAULT_FROM) { picking = true }
                TimeLine(stringResource(R.string.until), group.workTo ?: DEFAULT_TO) { picking = false }
            }
        }
    }
    picking?.let { from ->
        TimeDialog(
            if (from) group.workFrom ?: DEFAULT_FROM else group.workTo ?: DEFAULT_TO,
            onPick = { minute -> picking = null; if (from) onHours(minute, group.workTo ?: DEFAULT_TO) else onHours(group.workFrom ?: DEFAULT_FROM, minute) },
            onDismiss = { picking = null },
        )
    }
}

private const val DEFAULT_FROM = 9 * 60
private const val DEFAULT_TO = 17 * 60

@Composable
private fun SwitchLine(title: String, checked: Boolean, onChange: (Boolean) -> Unit) {
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Text(title, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
        Switch(checked, onChange)
    }
}

@Composable
private fun TimeLine(title: String, minute: Minutes, onClick: () -> Unit) {
    Row(Modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
        Text(title, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
        TextButton(onClick = onClick) { Text(formatMinutes(minute), style = MonoDigits.copy(fontSize = MaterialTheme.typography.titleMedium.fontSize)) }
    }
}
