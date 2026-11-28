package com.josh.syncday.ui.links

import androidx.compose.animation.AnimatedContent
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.GroupAdd
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.groups.InvitePreview
import com.josh.syncday.data.api.ApiException
import com.josh.syncday.ui.auth.AuthScreen
import com.josh.syncday.ui.root.say
import com.josh.syncday.ui.theme.Syncday
import kotlinx.coroutines.launch

/**
 * Where a shared invite link lands. Signed out, it asks for an account first
 * and shows the invitation the moment there is one, so the link never has to be opened twice.
 */
@Composable
fun InviteScreen(container: AppContainer, token: String, onClose: () -> Unit) {
    val account by container.session.account.collectAsState()
    if (account == null) {
        Box(Modifier.fillMaxSize()) {
            AuthScreen(container)
            SignInNote(Modifier.align(Alignment.TopCenter))
        }
    } else {
        LinkSheet(stringResource(R.string.invitation), onClose) { InviteJoin(container, token, onClose) }
    }
}

@Composable
private fun SignInNote(modifier: Modifier) {
    val accent = Syncday.colors.accent
    Row(
        modifier.statusBarsPadding().padding(16.dp).fillMaxWidth().background(accent.soft, RoundedCornerShape(18.dp)).padding(14.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Icon(Icons.Rounded.GroupAdd, null, tint = accent.text)
        Text(stringResource(R.string.invite_sign_in_note), color = accent.text, style = MaterialTheme.typography.bodyMedium)
    }
}

private sealed interface Status {
    data object Loading : Status
    data class Asking(val preview: InvitePreview, val joining: Boolean = false) : Status
    data class Joined(val group: String) : Status
    data class Failed(val reason: String) : Status
}

/** Shows what the invitation is for and joins only when the person says so: a link can reach the wrong person. */
@Composable
private fun InviteJoin(container: AppContainer, token: String, onClose: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val haptics = LocalHapticFeedback.current
    var status by remember { mutableStateOf<Status>(Status.Loading) }

    LaunchedEffect(token) {
        status = try {
            Status.Asking(container.groupsApi.inspect(token))
        } catch (failure: Exception) {
            Status.Failed(context.say(failure))
        }
    }
    LaunchedEffect(status) {
        when (status) {
            is Status.Joined -> haptics.performHapticFeedback(HapticFeedbackType.Confirm)
            is Status.Failed -> haptics.performHapticFeedback(HapticFeedbackType.Reject)
            else -> Unit
        }
    }

    fun join(preview: InvitePreview) {
        status = Status.Asking(preview, joining = true)
        scope.launch {
            status = try {
                val invite = container.groupsApi.acceptLink(token)
                container.coordinator.syncNow()
                Status.Joined(invite.groupName)
            } catch (failure: Exception) {
                Status.Failed(if (failure is ApiException && failure.isLimit) context.getString(R.string.group_full) else context.say(failure))
            }
        }
    }

    Column(Modifier.fillMaxWidth().padding(top = 48.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(16.dp)) {
        AnimatedContent(status, contentKey = { it::class }, label = "invite") { current -> StatusSymbol(current) }
        val (headline, detail) = when (val current = status) {
            Status.Loading -> stringResource(R.string.opening_invite) to null
            is Status.Asking -> stringResource(R.string.join_q, current.preview.groupName) to summary(current.preview)
            is Status.Joined -> stringResource(R.string.joined_group, current.group) to null
            is Status.Failed -> stringResource(R.string.invite_unusable) to current.reason
        }
        Text(headline, style = MaterialTheme.typography.headlineSmall, textAlign = TextAlign.Center)
        detail?.let {
            Text(it, textAlign = TextAlign.Center, color = if (status is Status.Failed) Syncday.colors.danger else Syncday.colors.neutrals.textSecondary)
        }
        Spacer(Modifier.size(24.dp))
        when (val current = status) {
            Status.Loading -> Unit
            is Status.Asking -> {
                FilledButton(stringResource(R.string.join), busy = current.joining) { join(current.preview) }
                TextButton(onClick = onClose, enabled = !current.joining) { Text(stringResource(R.string.not_now)) }
            }
            else -> FilledButton(stringResource(R.string.done), onClick = onClose)
        }
    }
}

@Composable
private fun StatusSymbol(status: Status) {
    val accent = Syncday.colors.accent
    Box(Modifier.size(88.dp).background(accent.soft, CircleShape), contentAlignment = Alignment.Center) {
        when (status) {
            Status.Loading -> CircularProgressIndicator(Modifier.size(36.dp))
            is Status.Asking -> Icon(Icons.Rounded.GroupAdd, null, tint = accent.text, modifier = Modifier.size(42.dp))
            is Status.Joined -> Icon(Icons.Rounded.CheckCircle, null, tint = accent.text, modifier = Modifier.size(42.dp))
            is Status.Failed -> Icon(Icons.Rounded.ErrorOutline, null, tint = Syncday.colors.danger, modifier = Modifier.size(42.dp))
        }
    }
}

/** "Invited by Jana · 4 people" */
@Composable
private fun summary(preview: InvitePreview): String {
    val people = pluralStringResource(R.plurals.people_count, preview.memberCount, preview.memberCount)
    val by = preview.invitedByName?.takeIf { it.isNotBlank() } ?: return people
    return stringResource(R.string.invited_by, by) + " · " + people
}
