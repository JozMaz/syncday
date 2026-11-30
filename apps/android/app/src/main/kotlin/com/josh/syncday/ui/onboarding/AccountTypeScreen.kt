package com.josh.syncday.ui.onboarding

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.auth.TextLimit
import com.josh.syncday.core.domain.AccountType
import com.josh.syncday.core.groups.defaultEventPolicy
import com.josh.syncday.ui.components.ProBadge
import com.josh.syncday.ui.components.SymbolTile
import com.josh.syncday.ui.root.FormField
import com.josh.syncday.ui.root.say
import com.josh.syncday.ui.theme.Syncday
import com.josh.syncday.ui.theme.symbolIcon
import kotlinx.coroutines.launch

private data class Copy(val title: Int, val tagline: Int, val symbol: String, val features: List<Triple<String, Int, Boolean>>, val groupTitle: Int)

private fun copyOf(type: AccountType) = when (type) {
    AccountType.personal -> Copy(R.string.type_personal, R.string.tagline_personal, "person.fill", listOf(
        Triple("sparkles", R.string.feature_smart_planning, true), Triple("drop.fill", R.string.feature_habits, false), Triple("timer", R.string.feature_focus, false)), R.string.name_group)
    AccountType.family -> Copy(R.string.type_family, R.string.tagline_family, "figure.2.and.child.holdinghands", listOf(
        Triple("calendar", R.string.feature_family_calendar, false), Triple("drop.fill", R.string.feature_shared_goals, true), Triple("person.crop.circle.fill", R.string.feature_who_today, false)), R.string.name_family)
    AccountType.business -> Copy(R.string.type_business, R.string.tagline_business, "briefcase.fill", listOf(
        Triple("clock.fill", R.string.feature_shifts, false), Triple("calendar", R.string.feature_availability, true), Triple("chart.bar.fill", R.string.feature_team_progress, true)), R.string.name_business)
    AccountType.group -> Copy(R.string.type_group, R.string.tagline_group, "person.3.fill", listOf(
        Triple("person.3.fill", R.string.feature_sessions, false), Triple("hand.wave.fill", R.string.feature_rsvp, true), Triple("bell.fill", R.string.feature_announcements, true)), R.string.name_group)
}

/**
 * How the person will use Syncday, then notifications while Android has not
 * been asked about them. Shared kinds go on to name their first group; the
 * choice is handed to the account only at the end, so the gate stays up until
 * the last step.
 */
@Composable
fun AccountTypeScreen(container: AppContainer) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var chosen by rememberSaveable { mutableStateOf<AccountType?>(null) }
    var naming by rememberSaveable { mutableStateOf(false) }
    var asking by rememberSaveable { mutableStateOf(false) }
    var groupName by rememberSaveable { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf<String?>(null) }

    fun finish(type: AccountType) {
        busy = true
        scope.launch {
            try {
                container.auth.updateProfile(accountType = type)
            } catch (error: Exception) {
                message = context.say(error)
            }
            busy = false
        }
    }

    fun afterType(type: AccountType) {
        if (type.createsGroup) naming = true else finish(type)
    }

    fun createGroup(type: AccountType) {
        busy = true
        scope.launch {
            try {
                val created = container.groupsApi.create(groupName)
                val policy = type.defaultEventPolicy
                if (policy != created.group.eventPolicy) container.groupsApi.update(created.group.id, policy = policy)
                container.coordinator.syncNow()
                container.auth.updateProfile(accountType = type)
            } catch (error: Exception) {
                message = context.say(error)
            }
            busy = false
        }
    }

    Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        Column(
            Modifier.fillMaxSize().systemBarsPadding().imePadding().verticalScroll(rememberScrollState()).padding(20.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Column(Modifier.widthIn(max = 520.dp).fillMaxWidth()) {
                val type = chosen
                if (asking && type != null) {
                    NotificationStep(type) { granted ->
                        if (granted) container.scope.launch { container.notifications.replan(force = true) }
                        asking = false
                        afterType(type)
                    }
                } else if (naming && type != null) {
                    val copy = copyOf(type)
                    Spacer(Modifier.height(32.dp))
                    SymbolTile(copy.symbol, type.color, size = 64.dp, modifier = Modifier.align(Alignment.CenterHorizontally))
                    Spacer(Modifier.height(16.dp))
                    Text(stringResource(copy.groupTitle), style = MaterialTheme.typography.headlineMedium, modifier = Modifier.fillMaxWidth(), textAlign = TextAlign.Center)
                    Spacer(Modifier.height(8.dp))
                    Text(stringResource(R.string.group_setup_body), color = Syncday.colors.neutrals.textSecondary, modifier = Modifier.fillMaxWidth(), textAlign = TextAlign.Center)
                    Spacer(Modifier.height(24.dp))
                    FormField(groupName, { groupName = it.take(TextLimit.GROUP_NAME) }, stringResource(R.string.name), Modifier.fillMaxWidth(), capitalization = KeyboardCapitalization.Words, imeAction = ImeAction.Done)
                    message?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                    Spacer(Modifier.height(16.dp))
                    Button(onClick = { createGroup(type) }, enabled = !busy && groupName.isNotBlank(), modifier = Modifier.fillMaxWidth().height(52.dp), shape = MaterialTheme.shapes.small) {
                        if (busy) CircularProgressIndicator(Modifier.size(20.dp), strokeWidth = 2.dp) else Text(stringResource(R.string.create_and_continue))
                    }
                    TextButton(onClick = { finish(type) }, enabled = !busy, modifier = Modifier.align(Alignment.CenterHorizontally)) { Text(stringResource(R.string.skip_for_now)) }
                } else {
                    Spacer(Modifier.height(24.dp))
                    Text(stringResource(R.string.how_use), style = MaterialTheme.typography.headlineMedium)
                    Spacer(Modifier.height(20.dp))
                    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        AccountType.entries.forEach { option -> TypeCard(option, chosen == option) { chosen = option } }
                    }
                    message?.let { Text(it, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(top = 8.dp)) }
                    Spacer(Modifier.height(20.dp))
                    Button(
                        onClick = { type?.let { if (needsNotificationAsk(context)) asking = true else afterType(it) } },
                        enabled = type != null && !busy,
                        modifier = Modifier.fillMaxWidth().height(52.dp),
                        shape = MaterialTheme.shapes.small,
                    ) {
                        if (busy) CircularProgressIndicator(Modifier.size(20.dp), strokeWidth = 2.dp) else Text(stringResource(R.string.continue_))
                    }
                }
            }
        }
    }
}

@Composable
internal fun TypeCard(type: AccountType, selected: Boolean, onClick: () -> Unit) {
    val copy = copyOf(type)
    val ramp = Syncday.colors.ramp(type.color)
    val border by animateColorAsState(if (selected) ramp.base else Syncday.colors.neutrals.separator, label = "border")
    Surface(
        onClick = onClick,
        shape = RoundedCornerShape(22.dp),
        color = if (selected) ramp.soft.copy(alpha = 0.45f) else MaterialTheme.colorScheme.surfaceContainerLowest,
        border = BorderStroke(if (selected) 2.dp else 1.dp, border),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(Modifier.padding(16.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                SymbolTile(copy.symbol, type.color, size = 44.dp)
                Column(Modifier.padding(start = 14.dp).weight(1f)) {
                    Text(stringResource(copy.title), style = MaterialTheme.typography.titleMedium)
                    Text(stringResource(copy.tagline), style = MaterialTheme.typography.bodyMedium, color = Syncday.colors.neutrals.textSecondary)
                }
            }
            AnimatedVisibility(selected) {
                Column(Modifier.padding(top = 12.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    copy.features.forEach { (symbol, text, pro) ->
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Icon(symbolIcon(symbol), null, tint = ramp.text, modifier = Modifier.size(20.dp))
                            Text(stringResource(text), style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(start = 12.dp).weight(1f))
                            if (pro) ProBadge()
                        }
                    }
                }
            }
        }
    }
}
