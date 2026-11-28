package com.josh.syncday.ui.onboarding

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material3.ExperimentalMaterial3Api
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
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.domain.AccountType
import com.josh.syncday.ui.links.FilledButton
import com.josh.syncday.ui.main.Nav
import com.josh.syncday.ui.root.say
import kotlinx.coroutines.launch

/** The same choice as onboarding, opened from Settings. Changing it removes nothing. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AccountTypeSettingScreen(container: AppContainer, nav: Nav) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val account by container.session.account.collectAsState()
    var selection by remember { mutableStateOf<AccountType?>(null) }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    val chosen = selection ?: account?.accountType ?: AccountType.personal

    fun save() {
        busy = true
        error = null
        scope.launch {
            try {
                container.auth.updateProfile(accountType = chosen)
                nav.back()
            } catch (failure: Exception) {
                error = context.say(failure)
            }
            busy = false
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(stringResource(R.string.account_type)) },
                navigationIcon = { IconButton(onClick = { nav.back() }, enabled = !busy) { Icon(Icons.Rounded.Close, stringResource(R.string.close)) } },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background),
            )
        },
    ) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text(stringResource(R.string.how_use), style = MaterialTheme.typography.headlineSmall)
            AccountType.entries.forEach { option -> TypeCard(option, chosen == option) { selection = option } }
            error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
            FilledButton(stringResource(R.string.save), busy = busy, enabled = chosen != account?.accountType, onClick = ::save)
        }
    }
}
