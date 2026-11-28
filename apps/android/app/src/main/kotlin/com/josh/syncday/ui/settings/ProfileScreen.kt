package com.josh.syncday.ui.settings

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.Logout
import androidx.compose.material.icons.rounded.DeleteForever
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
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
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.auth.Field
import com.josh.syncday.core.auth.validateProfile
import com.josh.syncday.core.plan.isPro
import com.josh.syncday.data.auth.NameEdit
import com.josh.syncday.ui.components.ColorSwatches
import com.josh.syncday.ui.components.PersonAvatar
import com.josh.syncday.ui.components.SectionLabel
import com.josh.syncday.ui.main.Nav
import com.josh.syncday.ui.root.FormField
import com.josh.syncday.ui.root.say
import com.josh.syncday.ui.theme.Syncday
import kotlinx.coroutines.launch

/** Your name and colour, your email and plan, and the way out: sign out or delete the account. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ProfileScreen(container: AppContainer, nav: Nav) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val account by container.session.account.collectAsState()
    val viewer = account ?: return
    var first by remember { mutableStateOf(viewer.firstName ?: "") }
    var last by remember { mutableStateOf(viewer.lastName ?: "") }
    var errors by remember { mutableStateOf(emptyMap<Field, String>()) }
    var message by remember { mutableStateOf<String?>(null) }
    var signingOut by remember { mutableStateOf(false) }
    var deleting by remember { mutableStateOf(false) }
    var password by remember { mutableStateOf("") }
    var sent by remember { mutableStateOf(false) }
    val changed = first.trim() != (viewer.firstName ?: "") || last.trim() != (viewer.lastName ?: "")

    fun saveNames() {
        errors = validateProfile(first, last).mapValues { context.say(it.value) }
        if (errors.isNotEmpty()) return
        scope.launch {
            message = try {
                container.auth.updateProfile(NameEdit.Set(first), NameEdit.Set(last)); null
            } catch (error: Exception) { context.say(error) }
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(stringResource(R.string.profile)) },
                navigationIcon = { IconButton(onClick = { nav.back() }) { Icon(Icons.AutoMirrored.Rounded.ArrowBack, stringResource(R.string.back)) } },
                actions = { if (changed) TextButton(onClick = ::saveNames) { Text(stringResource(R.string.save)) } },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background),
            )
        },
    ) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).imePadding().verticalScroll(rememberScrollState()).padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Box(Modifier.fillMaxWidth().padding(vertical = 12.dp), contentAlignment = Alignment.Center) {
                val initials = listOfNotNull(first.trim().firstOrNull(), last.trim().firstOrNull()).joinToString("").uppercase().ifEmpty { "?" }
                com.josh.syncday.ui.avatar.AvatarPicker(container, viewer)
            }
            FormField(first, { first = it }, stringResource(R.string.first_name), Modifier.fillMaxWidth(), errors[Field.FirstName], capitalization = KeyboardCapitalization.Words)
            FormField(last, { last = it }, stringResource(R.string.last_name), Modifier.fillMaxWidth(), errors[Field.LastName], capitalization = KeyboardCapitalization.Words)
            message?.let { Text(it, color = MaterialTheme.colorScheme.error) }
            SectionLabel(stringResource(R.string.colour), Modifier.padding(start = 0.dp))
            ColorSwatches(viewer.color) { color -> scope.launch { runCatching { container.auth.updateProfile(color = color) } } }
            SectionLabel(stringResource(R.string.account), Modifier.padding(start = 0.dp))
            RowGroup {
                LinkRow(stringResource(R.string.email), value = viewer.email, onClick = { nav.changeEmail() })
                LinkRow(
                    stringResource(R.string.email_status),
                    value = stringResource(if (viewer.emailVerified) R.string.confirmed else if (sent) R.string.check_inbox else R.string.not_confirmed),
                    chevron = false,
                    onClick = if (viewer.emailVerified) null else ({ scope.launch { runCatching { container.auth.sendVerification() }; sent = true } }),
                )
                LinkRow(stringResource(R.string.plan), value = stringResource(if (isPro(viewer.plan)) R.string.pro_plan else R.string.free), chevron = false)
            }
            Spacer(Modifier.height(8.dp))
            RowGroup {
                LinkRow(stringResource(R.string.sign_out), icon = Icons.AutoMirrored.Rounded.Logout, chevron = false, onClick = { signingOut = true })
                LinkRow(
                    stringResource(R.string.delete_account), icon = Icons.Rounded.DeleteForever, iconTint = Syncday.colors.danger,
                    titleColor = Syncday.colors.danger, chevron = false, onClick = { deleting = true },
                )
            }
            Spacer(Modifier.height(32.dp))
        }
    }

    if (signingOut) {
        AlertDialog(
            onDismissRequest = { signingOut = false },
            title = { Text(stringResource(R.string.sign_out)) },
            text = { Text(stringResource(R.string.sign_out_body)) },
            confirmButton = {
                TextButton(onClick = {
                    signingOut = false
                    scope.launch {
                        // Give pending changes a moment to reach the server before the phone forgets them.
                        kotlinx.coroutines.withTimeoutOrNull(5_000) { container.sync.sync() }
                        container.auth.signOut()
                    }
                }) { Text(stringResource(R.string.sign_out)) }
            },
            dismissButton = { TextButton(onClick = { signingOut = false }) { Text(stringResource(R.string.cancel)) } },
        )
    }
    if (deleting) {
        var error by remember { mutableStateOf<String?>(null) }
        AlertDialog(
            onDismissRequest = { deleting = false },
            title = { Text(stringResource(R.string.delete_account_q)) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Text(stringResource(R.string.delete_account_body))
                    if (viewer.hasPassword) {
                        Text(stringResource(R.string.enter_password_delete))
                        FormField(password, { password = it }, stringResource(R.string.password), Modifier.fillMaxWidth(), error, password = true)
                    }
                }
            },
            confirmButton = {
                TextButton(onClick = {
                    scope.launch {
                        try {
                            container.auth.deleteAccount(password.takeIf { viewer.hasPassword })
                        } catch (failure: Exception) {
                            error = context.say(failure)
                        }
                    }
                }) { Text(stringResource(R.string.delete_account), color = MaterialTheme.colorScheme.error) }
            },
            dismissButton = { TextButton(onClick = { deleting = false }) { Text(stringResource(R.string.cancel)) } },
        )
    }
}
