package com.josh.syncday.ui.groups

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
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.domain.Plan
import com.josh.syncday.core.groups.GroupRole
import com.josh.syncday.core.groups.groupLimits
import com.josh.syncday.core.recurrence.expandDay
import com.josh.syncday.ui.habits.ProDialog
import com.josh.syncday.ui.main.Nav
import com.josh.syncday.ui.theme.Syncday
import kotlinx.coroutines.launch

/** One group: who is in it, what it has on today, and everything its owner can change. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun GroupScreen(container: AppContainer, nav: Nav, groupId: String) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val directory by container.directory.collectAsState()
    val schedule by container.queries.schedule.collectAsState()
    val notes by container.queries.notes.collectAsState()
    val moment by container.clock.moment.collectAsState()
    val account by container.session.account.collectAsState()
    val model = remember(groupId) { GroupModel(container, context, groupId) }
    val state = directory.group(groupId)
    val isOwner = state?.isOwner == true

    // Again whenever someone joins, so an invitation just accepted, here or on
    // another phone, stops showing as invited the moment its person arrives.
    val memberIds = state?.members?.map { it.userId }?.sorted()
    LaunchedEffect(groupId, isOwner, memberIds) { model.loadInvites(isOwner) }

    Scaffold(
        topBar = {
            TopAppBar(
                title = {},
                navigationIcon = { IconButton(onClick = { nav.back() }) { Icon(Icons.AutoMirrored.Rounded.ArrowBack, stringResource(R.string.back)) } },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background),
            )
        },
    ) { padding ->
        if (state == null) {
            Box(Modifier.fillMaxSize().padding(padding), contentAlignment = Alignment.Center) {
                Text(stringResource(R.string.group_gone), color = Syncday.colors.neutrals.textSecondary)
            }
            return@Scaffold
        }
        val group = state.group
        val members = state.members.sortedBy { it.role != GroupRole.owner }
        val plans = schedule?.let { data -> expandDay(data.rules, data.overrides, moment.date).filter { it.groupId == groupId }.sortedBy { it.startMinute } }.orEmpty()
        val groupNotes = notes.filter { it.groupId == groupId }.sortedByDescending { it.createdAt }.take(NOTES_SHOWN)
        val viewerName = directory.name(directory.viewerId) ?: ""

        fun invite(email: String) = scope.launch { model.invite(email)?.let { shareInvite(context, viewerName, group.name, it) } }
        fun openTeam() = nav.team(groupId)

        Column(
            Modifier.fillMaxSize().padding(padding).imePadding().verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(20.dp),
        ) {
            Column(Modifier.padding(horizontal = 16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                GroupHero(state, directory, members.map { it.userId })
                GroupActions(state, ::invite, onPlan = { nav.newEvent(moment.date, groupId = groupId) }, onTeam = ::openTeam)
            }
            schedule?.let { data -> GroupToday(plans, data, directory) { nav.event(it.ruleId, it.date) } }
            MembersSection(
                members, directory, isOwner,
                onRole = { userId, role -> scope.launch { model.setRole(userId, role) } },
                onRemove = { userId -> scope.launch { model.remove(userId) } },
            )
            if (isOwner) {
                val max = groupLimits(account?.plan ?: Plan.free).maxMembers
                InviteSection(
                    model.invites, members.size + model.invites.size, max, model.busy,
                    onInvite = ::invite,
                    onCancel = { scope.launch { model.cancelInvite(it.id) } },
                    onFull = { model.limited = true },
                )
            }
            GroupNotesSection(groupNotes, state.isPro && state.canWrite, directory) { text -> scope.launch { container.club.post(groupId, text) } }
            NameField(group.name, isOwner) { scope.launch { model.rename(it) } }
            PolicyField(group.eventPolicy, isOwner) { scope.launch { model.setPolicy(it) } }
            TeamSection(
                group, state.isPro, isOwner, state.members.firstOrNull { directory.isViewer(it.userId) }?.shareBusy == true,
                onTeam = ::openTeam,
                onShare = { scope.launch { model.setShareBusy(it) } },
                onHours = { from, to -> scope.launch { if (from != null && to != null) model.setWorkHours(from, to) else model.clearWorkHours() } },
            )
            model.error?.let { Text(it, color = Syncday.colors.danger, style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(horizontal = 20.dp)) }
            ExitGroupSection(group.name, isOwner, model.busy, exit = { model.exit(isOwner) }, onDone = { nav.back() })
            Spacer(Modifier.height(24.dp))
        }
    }
    if (model.limited) ProDialog(stringResource(R.string.larger_groups)) { model.limited = false }
}

private const val NOTES_SHOWN = 3
