package com.josh.syncday.ui.settings

import android.content.Intent
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.HelpOutline
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowRight
import androidx.compose.material.icons.rounded.Notifications
import androidx.compose.material.icons.rounded.ChatBubbleOutline
import androidx.compose.material.icons.rounded.Email
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Palette
import androidx.compose.material.icons.rounded.Sync
import androidx.compose.material.icons.rounded.WorkspacePremium
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.LargeTopAppBar
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.core.net.toUri
import com.josh.syncday.BuildConfig
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.plan.isPro
import com.josh.syncday.data.sync.SyncOutcome
import com.josh.syncday.ui.components.PersonAvatar
import com.josh.syncday.ui.components.ProBadge
import com.josh.syncday.ui.components.SectionLabel
import com.josh.syncday.ui.components.SyncdayCard
import com.josh.syncday.ui.groups.GroupsSection
import com.josh.syncday.ui.main.Nav
import com.josh.syncday.ui.groups.kindSymbol
import com.josh.syncday.ui.theme.symbolIcon
import com.josh.syncday.ui.theme.Syncday

/** Who you are, your plan, your groups and how the app looks and reminds. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SettingsScreen(container: AppContainer, nav: Nav) {
    val context = LocalContext.current
    val account by container.session.account.collectAsState()
    val status by container.sync.status.collectAsState()
    val pending by container.queries.pendingCount.collectAsState(0)
    val bar = TopAppBarDefaults.exitUntilCollapsedScrollBehavior()
    val viewer = account ?: return
    fun open(url: String) = context.startActivity(Intent(Intent.ACTION_VIEW, url.toUri()))

    Scaffold(
        modifier = Modifier.nestedScroll(bar.nestedScrollConnection),
        topBar = {
            LargeTopAppBar(
                title = { Text(stringResource(R.string.settings)) }, scrollBehavior = bar,
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background, scrolledContainerColor = MaterialTheme.colorScheme.surfaceContainer),
            )
        },
    ) { padding ->
        Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(top = padding.calculateTopPadding()).padding(horizontal = 16.dp)) {
            SyncdayCard(Modifier.fillMaxWidth(), padding = PaddingValues(0.dp)) {
                Row(Modifier.fillMaxWidth().clickable { nav.profile() }.padding(16.dp), verticalAlignment = Alignment.CenterVertically) {
                    val initials = listOfNotNull(viewer.firstName?.firstOrNull(), viewer.lastName?.firstOrNull()).joinToString("").uppercase().ifEmpty { "?" }
                    PersonAvatar(initials, viewer.color, size = 56.dp, imageUrl = com.josh.syncday.ui.components.avatarUrl(viewer.avatarUrl))
                    Column(Modifier.padding(start = 14.dp).weight(1f)) {
                        Text(listOfNotNull(viewer.firstName, viewer.lastName).joinToString(" ").ifEmpty { viewer.email ?: "" }, style = MaterialTheme.typography.titleMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Text(viewer.email ?: "", style = MaterialTheme.typography.bodyMedium, color = Syncday.colors.neutrals.textSecondary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                    Icon(Icons.AutoMirrored.Rounded.KeyboardArrowRight, null, tint = Syncday.colors.neutrals.textTertiary)
                }
            }

            Spacer(Modifier.height(12.dp))
            RowGroup {
                val type = viewer.accountType ?: com.josh.syncday.core.domain.AccountType.personal
                LinkRow(stringResource(R.string.account_type), value = stringResource(typeName(type)), icon = symbolIcon(kindSymbol(type)), iconTint = Syncday.colors.ramp(type.color).base, onClick = { nav.accountType() })
            }

            SectionLabel(stringResource(R.string.plan))
            RowGroup {
                Custom {
                    Row(Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 14.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                        Icon(Icons.Rounded.WorkspacePremium, null, tint = Syncday.colors.accent.base)
                        Text(stringResource(R.string.plan), style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
                        if (isPro(viewer.plan)) ProBadge() else Text(stringResource(R.string.free), color = Syncday.colors.neutrals.textSecondary)
                    }
                }
                if (!isPro(viewer.plan)) Custom {
                    Text(stringResource(R.string.pro_on_android), style = MaterialTheme.typography.bodySmall, color = Syncday.colors.neutrals.textSecondary, modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp))
                }
            }

            GroupsSection(container, nav)

            CalendarSection(container, nav)

            SectionLabel(stringResource(R.string.appearance))
            RowGroup {
                LinkRow(stringResource(R.string.appearance), icon = Icons.Rounded.Palette, onClick = { nav.appearance() })
                LinkRow(stringResource(R.string.notifications), icon = Icons.Rounded.Notifications, onClick = { nav.notifications() })
            }

            SectionLabel(stringResource(R.string.help_improve))
            RowGroup {
                LinkRow(stringResource(R.string.share_feedback), icon = Icons.Rounded.ChatBubbleOutline, onClick = { nav.feedback() })
                LinkRow(stringResource(R.string.email_us), icon = Icons.Rounded.Email, onClick = {
                    context.startActivity(Intent(Intent.ACTION_SENDTO, "mailto:support@getsyncday.com".toUri()))
                })
            }

            SectionLabel(stringResource(R.string.about_syncday))
            RowGroup {
                LinkRow(stringResource(R.string.support), icon = Icons.AutoMirrored.Rounded.HelpOutline, onClick = { open("https://getsyncday.com/support") })
                LinkRow(stringResource(R.string.privacy_policy), icon = Icons.Rounded.Lock, onClick = { open("https://getsyncday.com/privacy") })
                LinkRow(stringResource(R.string.terms_of_use), icon = Icons.Rounded.Info, onClick = { open("https://getsyncday.com/terms") })
                LinkRow(stringResource(R.string.sync), value = syncText(status.running, status.last, pending), icon = Icons.Rounded.Sync, chevron = false, onClick = { container.coordinator.syncNow() })
                LinkRow(stringResource(R.string.version), value = "${BuildConfig.VERSION_NAME} (${BuildConfig.VERSION_CODE})", chevron = false)
            }
            Spacer(Modifier.height(32.dp))
        }
    }
}

@Composable
private fun syncText(running: Boolean, last: SyncOutcome?, pending: Int): String = when {
    running -> stringResource(R.string.syncing)
    last is SyncOutcome.Offline -> stringResource(R.string.offline_retry)
    last is SyncOutcome.Failed -> stringResource(R.string.couldnt_sync)
    pending > 0 -> stringResource(R.string.syncing)
    else -> stringResource(R.string.up_to_date)
}

private fun typeName(type: com.josh.syncday.core.domain.AccountType) = when (type) {
    com.josh.syncday.core.domain.AccountType.personal -> R.string.type_personal
    com.josh.syncday.core.domain.AccountType.family -> R.string.type_family
    com.josh.syncday.core.domain.AccountType.business -> R.string.type_business
    com.josh.syncday.core.domain.AccountType.group -> R.string.type_group
}
