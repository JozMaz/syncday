package com.josh.syncday.ui.settings

import android.os.Build
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.unit.dp
import com.josh.syncday.BuildConfig
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.app.deviceModel
import com.josh.syncday.core.auth.TextLimit
import com.josh.syncday.ui.main.Nav
import com.josh.syncday.ui.root.FormField
import com.josh.syncday.ui.root.say
import com.josh.syncday.ui.theme.Syncday
import kotlinx.coroutines.launch

/** An idea or a problem, sent straight to the person who makes Syncday. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun FeedbackScreen(container: AppContainer, nav: Nav) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val account by container.session.account.collectAsState()
    var kind by remember { mutableStateOf("idea") }
    var message by remember { mutableStateOf("") }
    var status by remember { mutableStateOf<String?>(null) }
    var sent by remember { mutableStateOf(false) }
    val verified = account?.emailVerified == true

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(stringResource(R.string.feedback)) },
                navigationIcon = { IconButton(onClick = { nav.back() }) { Icon(Icons.AutoMirrored.Rounded.ArrowBack, stringResource(R.string.back)) } },
                actions = {
                    TextButton(enabled = verified && message.isNotBlank() && !sent, onClick = {
                        scope.launch {
                            try {
                                container.auth.sendFeedback(kind, message.trim(), mapOf(
                                    "appVersion" to "${BuildConfig.VERSION_NAME} (${BuildConfig.VERSION_CODE}) Android",
                                    "osVersion" to "Android ${Build.VERSION.RELEASE}",
                                    "device" to deviceModel(),
                                    "language" to container.language(),
                                ))
                                sent = true
                                status = context.getString(R.string.thank_you)
                            } catch (error: Exception) {
                                status = context.say(error)
                            }
                        }
                    }) { Text(stringResource(R.string.send)) }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background),
            )
        },
    ) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).imePadding().padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
                listOf("idea" to R.string.idea, "problem" to R.string.problem, "other" to R.string.something_else).forEachIndexed { index, (key, label) ->
                    SegmentedButton(selected = kind == key, onClick = { kind = key }, shape = SegmentedButtonDefaults.itemShape(index, 3)) { Text(stringResource(label), maxLines = 1) }
                }
            }
            FormField(message, { message = it.take(TextLimit.FEEDBACK) }, stringResource(R.string.message), Modifier.fillMaxWidth(), singleLine = false, minLines = 6, capitalization = KeyboardCapitalization.Sentences)
            Text(stringResource(if (verified) R.string.every_message_read else R.string.confirm_email_first), style = MaterialTheme.typography.bodySmall, color = Syncday.colors.neutrals.textSecondary)
            status?.let { Text(it, style = MaterialTheme.typography.titleMedium, color = if (sent) Syncday.colors.accent.text else MaterialTheme.colorScheme.error) }
        }
    }
}
