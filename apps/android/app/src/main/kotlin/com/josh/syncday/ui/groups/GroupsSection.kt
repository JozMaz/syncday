package com.josh.syncday.ui.groups

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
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
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.domain.AccountType
import com.josh.syncday.core.groups.GroupInvite
import com.josh.syncday.ui.components.ProBadge
import com.josh.syncday.ui.components.SectionLabel
import com.josh.syncday.ui.components.SymbolTile
import com.josh.syncday.ui.components.SyncdayCard
import com.josh.syncday.ui.main.Nav
import com.josh.syncday.ui.theme.Syncday
import kotlinx.coroutines.launch

/** Invitations waiting for an answer, the groups you are in, and tiles to start another. */
@Composable
fun GroupsSection(container: AppContainer, nav: Nav) {
    val scope = rememberCoroutineScope()
    val directory by container.directory.collectAsState()
    var invites by remember { mutableStateOf(emptyList<GroupInvite>()) }
    LaunchedEffect(directory.groups.size) { invites = runCatching { container.groupsApi.pending() }.getOrDefault(emptyList()) }

    SectionLabel(stringResource(R.string.groups))
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        invites.forEach { invite ->
            SyncdayCard(Modifier.fillMaxWidth()) {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(invite.groupName, style = MaterialTheme.typography.titleMedium)
                    invite.invitedByName?.let { Text(stringResource(R.string.invited_by, it), color = Syncday.colors.neutrals.textSecondary) }
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(onClick = {
                            scope.launch {
                                runCatching { container.groupsApi.accept(invite.id) }
                                container.coordinator.syncNow()
                                invites = invites - invite
                            }
                        }) { Text(stringResource(R.string.join)) }
                        OutlinedButton(onClick = {
                            scope.launch { runCatching { container.groupsApi.decline(invite.id) }; invites = invites - invite }
                        }) { Text(stringResource(R.string.decline)) }
                    }
                }
            }
        }
        directory.groups.forEach { state ->
            val ramp = Syncday.colors.ramp(state.colour)
            Surface(onClick = { nav.group(state.group.id) }, shape = RoundedCornerShape(22.dp), color = ramp.base, modifier = Modifier.fillMaxWidth()) {
                Column(Modifier.padding(18.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(state.group.name, style = MaterialTheme.typography.titleLarge, color = ramp.onBase, modifier = Modifier.weight(1f))
                        if (state.isPro) ProBadge()
                    }
                    val count = state.members.size
                    Text(
                        pluralStringResource(R.plurals.people_count, count, count) + if (state.isOwner) " · " + stringResource(R.string.you_own_it) else "",
                        style = MaterialTheme.typography.bodyMedium, color = ramp.onBase.copy(alpha = 0.85f),
                    )
                }
            }
        }
        SyncdayCard(Modifier.fillMaxWidth(), padding = PaddingValues(12.dp)) {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(stringResource(R.string.start_a_group), style = MaterialTheme.typography.titleSmall, modifier = Modifier.padding(start = 4.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    listOf(AccountType.family to R.string.type_family, AccountType.business to R.string.type_business, AccountType.group to R.string.type_group).forEach { (kind, label) ->
                        Surface(onClick = { nav.newGroup(kind.name) }, shape = RoundedCornerShape(16.dp), color = MaterialTheme.colorScheme.surfaceContainerHighest, modifier = Modifier.weight(1f)) {
                            Column(Modifier.padding(vertical = 12.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                SymbolTile(kindSymbol(kind), kind.color, size = 36.dp)
                                Text(stringResource(label), style = MaterialTheme.typography.labelLarge)
                            }
                        }
                    }
                }
            }
        }
    }
}

fun kindSymbol(kind: AccountType): String = when (kind) {
    AccountType.personal -> "person.fill"
    AccountType.family -> "figure.2.and.child.holdinghands"
    AccountType.business -> "briefcase.fill"
    AccountType.group -> "person.3.fill"
}
