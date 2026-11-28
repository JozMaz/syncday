package com.josh.syncday.ui.groups

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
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
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.auth.TextLimit
import com.josh.syncday.core.domain.AccountType
import com.josh.syncday.core.groups.EventPolicy
import com.josh.syncday.core.groups.defaultEventPolicy
import com.josh.syncday.data.api.ApiException
import com.josh.syncday.ui.components.SectionLabel
import com.josh.syncday.ui.main.Nav
import com.josh.syncday.ui.root.FormField
import com.josh.syncday.ui.root.say
import com.josh.syncday.ui.theme.Syncday
import kotlinx.coroutines.launch

/** A new group: its kind, its name and who may add events. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun NewGroupScreen(container: AppContainer, nav: Nav, kindName: String?) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var kind by remember { mutableStateOf(kindName?.let { runCatching { AccountType.valueOf(it) }.getOrNull() } ?: AccountType.family) }
    var name by remember { mutableStateOf("") }
    var policy by remember { mutableStateOf(kind.defaultEventPolicy) }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(stringResource(R.string.new_group)) },
                navigationIcon = { IconButton(onClick = { nav.back() }) { Icon(Icons.Rounded.Close, stringResource(R.string.close)) } },
                actions = {
                    TextButton(enabled = name.isNotBlank() && !busy, onClick = {
                        busy = true
                        scope.launch {
                            try {
                                val created = container.groupsApi.create(name)
                                if (policy != created.group.eventPolicy) container.groupsApi.update(created.group.id, policy = policy)
                                container.coordinator.syncNow()
                                nav.back()
                            } catch (failure: Exception) {
                                error = if (failure is ApiException && failure.isLimit) context.getString(R.string.free_group_limit) else context.say(failure)
                            }
                            busy = false
                        }
                    }) { Text(stringResource(R.string.create_group)) }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background),
            )
        },
    ) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).imePadding().padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            SectionLabel(stringResource(R.string.kind), Modifier.padding(start = 0.dp))
            SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
                listOf(AccountType.family, AccountType.business, AccountType.group).forEachIndexed { index, option ->
                    SegmentedButton(selected = kind == option, onClick = { kind = option; policy = option.defaultEventPolicy }, shape = SegmentedButtonDefaults.itemShape(index, 3)) {
                        Text(stringResource(when (option) { AccountType.family -> R.string.type_family; AccountType.business -> R.string.type_business; else -> R.string.type_group }))
                    }
                }
            }
            Text(
                stringResource(when (kind) { AccountType.family -> R.string.home_kids; AccountType.business -> R.string.shifts_meetings; else -> R.string.clubs_classes }),
                style = MaterialTheme.typography.bodySmall, color = Syncday.colors.neutrals.textSecondary,
            )
            FormField(name, { name = it.take(TextLimit.GROUP_NAME) }, stringResource(R.string.group_name), Modifier.fillMaxWidth(), capitalization = KeyboardCapitalization.Words)
            SectionLabel(stringResource(R.string.who_can_add), Modifier.padding(start = 0.dp))
            PolicyPicker(policy) { policy = it }
            error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PolicyPicker(policy: EventPolicy, onPick: (EventPolicy) -> Unit) {
    SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
        listOf(EventPolicy.everyone to R.string.everyone_plans, EventPolicy.editors to R.string.chosen_plan, EventPolicy.owner to R.string.only_i_plan).forEachIndexed { index, (option, label) ->
            SegmentedButton(selected = policy == option, onClick = { onPick(option) }, shape = SegmentedButtonDefaults.itemShape(index, 3)) {
                Text(stringResource(label), maxLines = 2, style = MaterialTheme.typography.labelMedium)
            }
        }
    }
}
