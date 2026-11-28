package com.josh.syncday.ui.onboarding

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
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
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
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
import com.josh.syncday.core.auth.Field
import com.josh.syncday.core.auth.validateProfile
import com.josh.syncday.data.auth.NameEdit
import com.josh.syncday.ui.components.PersonAvatar
import com.josh.syncday.ui.root.FormField
import com.josh.syncday.ui.root.say
import com.josh.syncday.ui.theme.Syncday
import kotlinx.coroutines.launch

/** "Nearly there": the name the person's groups will see, before anything else. */
@Composable
fun ProfileSetupScreen(container: AppContainer) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val account by container.session.account.collectAsState()
    var first by rememberSaveable { mutableStateOf(account?.firstName ?: "") }
    var last by rememberSaveable { mutableStateOf(account?.lastName ?: "") }
    var errors by remember { mutableStateOf(emptyMap<Field, String>()) }
    var message by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }

    fun submit() {
        errors = validateProfile(first, last).mapValues { context.say(it.value) }
        if (errors.isNotEmpty()) return
        busy = true
        scope.launch {
            try {
                container.auth.updateProfile(NameEdit.Set(first), NameEdit.Set(last), onboarded = true)
            } catch (error: Exception) {
                message = context.say(error)
            }
            busy = false
        }
    }

    Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        Column(
            Modifier.fillMaxSize().systemBarsPadding().imePadding().verticalScroll(rememberScrollState()).padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Column(Modifier.widthIn(max = 480.dp).fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
                Spacer(Modifier.height(40.dp))
                val initials = listOf(first, last).mapNotNull { it.trim().firstOrNull()?.uppercase() }.joinToString("").ifEmpty { "?" }
                account?.let { com.josh.syncday.ui.avatar.AvatarPicker(container, it) } ?: PersonAvatar(initials, com.josh.syncday.core.domain.ColorKey.blue, size = 96.dp)
                Spacer(Modifier.height(20.dp))
                Text(stringResource(R.string.nearly_there), style = MaterialTheme.typography.headlineMedium)
                Spacer(Modifier.height(8.dp))
                Text(stringResource(R.string.profile_setup_body), style = MaterialTheme.typography.bodyLarge, color = Syncday.colors.neutrals.textSecondary, textAlign = TextAlign.Center)
                account?.email?.takeIf { account?.emailVerified == false }?.let {
                    Spacer(Modifier.height(12.dp))
                    Text(stringResource(R.string.email_sent, it), style = MaterialTheme.typography.bodyMedium, color = Syncday.colors.neutrals.textTertiary, textAlign = TextAlign.Center)
                }
                Spacer(Modifier.height(24.dp))
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    FormField(first, { first = it }, stringResource(R.string.first_name), Modifier.fillMaxWidth(), errors[Field.FirstName], capitalization = KeyboardCapitalization.Words)
                    FormField(last, { last = it }, stringResource(R.string.last_name), Modifier.fillMaxWidth(), errors[Field.LastName], capitalization = KeyboardCapitalization.Words, imeAction = ImeAction.Done, onDone = ::submit)
                }
                message?.let { Text(it, color = MaterialTheme.colorScheme.error, modifier = Modifier.padding(top = 8.dp)) }
                Spacer(Modifier.height(16.dp))
                Button(onClick = ::submit, enabled = !busy, modifier = Modifier.fillMaxWidth().height(52.dp), shape = MaterialTheme.shapes.small) {
                    if (busy) CircularProgressIndicator(Modifier.size(20.dp), strokeWidth = 2.dp, color = MaterialTheme.colorScheme.onPrimary)
                    else Text(stringResource(R.string.continue_))
                }
            }
        }
    }
}
