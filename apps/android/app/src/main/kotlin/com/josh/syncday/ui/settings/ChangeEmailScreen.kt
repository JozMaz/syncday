package com.josh.syncday.ui.settings

import androidx.compose.animation.AnimatedContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.MarkEmailUnread
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.groups.isEmail
import com.josh.syncday.core.groups.normaliseEmail
import com.josh.syncday.data.api.ApiException
import com.josh.syncday.ui.links.FilledButton
import com.josh.syncday.ui.links.LinkSheet
import com.josh.syncday.ui.main.Nav
import com.josh.syncday.ui.root.FormField
import com.josh.syncday.ui.root.say
import com.josh.syncday.ui.theme.Syncday
import kotlinx.coroutines.launch

/**
 * A new address for the account. It only takes over once the link sent to it
 * is opened, and asking needs the password, so neither a typo nor an unlocked
 * phone can move the account to someone else's inbox.
 */
@Composable
fun ChangeEmailScreen(container: AppContainer, nav: Nav) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val haptics = LocalHapticFeedback.current
    val account by container.session.account.collectAsState()
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var sentTo by remember { mutableStateOf<String?>(null) }
    val address = normaliseEmail(email)
    val canSubmit = isEmail(address) && password.isNotEmpty() && !busy

    fun submit() {
        if (!canSubmit) return
        busy = true
        error = null
        scope.launch {
            try {
                if (container.auth.changeEmail(address, password)) {
                    haptics.performHapticFeedback(HapticFeedbackType.Confirm)
                    sentTo = address
                } else error = context.getString(R.string.email_not_sent)
            } catch (failure: Exception) {
                error = if (failure is ApiException && failure.status in setOf(401, 403)) context.getString(R.string.wrong_password) else context.say(failure)
            }
            busy = false
        }
    }

    LinkSheet(stringResource(R.string.change_email), onClose = { nav.back() }) {
        AnimatedContent(sentTo, label = "sent") { sent ->
            Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                if (sent != null) {
                    Icon(Icons.Rounded.MarkEmailUnread, null, tint = Syncday.colors.accent.base, modifier = Modifier.size(44.dp))
                    Text(stringResource(R.string.check_inbox_title), style = MaterialTheme.typography.headlineSmall)
                    Text(stringResource(R.string.change_email_sent, sent), color = Syncday.colors.neutrals.textSecondary)
                    FilledButton(stringResource(R.string.done)) { nav.back() }
                } else {
                    account?.email?.let { Text(stringResource(R.string.change_email_intro, it), color = Syncday.colors.neutrals.textSecondary) }
                    FormField(email, { email = it }, stringResource(R.string.new_email), Modifier.fillMaxWidth(), keyboardType = KeyboardType.Email)
                    FormField(password, { password = it }, stringResource(R.string.password), Modifier.fillMaxWidth(), password = true, imeAction = ImeAction.Send, onDone = ::submit)
                    error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
                    FilledButton(stringResource(R.string.send_email_link), busy = busy, enabled = canSubmit, onClick = ::submit)
                }
            }
        }
    }
}
