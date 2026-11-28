package com.josh.syncday.ui.team

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowRight
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Groups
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
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.data.api.ApiException
import com.josh.syncday.data.api.MemberAvailability
import com.josh.syncday.ui.components.Section
import com.josh.syncday.ui.dayTitle
import com.josh.syncday.ui.main.Nav
import com.josh.syncday.ui.root.say
import com.josh.syncday.ui.theme.Syncday
import java.time.LocalDate

/** Who in a group is busy when on one day, and the times they are all free. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TeamScreen(container: AppContainer, nav: Nav, groupId: String) {
    val context = LocalContext.current
    val haptics = LocalHapticFeedback.current
    val directory by container.directory.collectAsState()
    val moment by container.clock.moment.collectAsState()
    var picked by rememberSaveable { mutableStateOf(moment.date.toString()) }
    val date = LocalDate.parse(picked)
    var members by remember { mutableStateOf(emptyList<MemberAvailability>()) }
    var loading by remember { mutableStateOf(true) }
    var serverLocked by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    val state = directory.group(groupId)
    val locked = serverLocked || state?.isPro == false

    LaunchedEffect(groupId, date, locked) {
        if (locked) return@LaunchedEffect
        loading = true
        error = null
        try {
            members = container.groupsApi.availability(groupId, date.toString()).members
        } catch (failure: Exception) {
            if (failure is ApiException && failure.isLimit) serverLocked = true else error = context.say(failure)
        }
        loading = false
    }

    fun move(days: Long) {
        haptics.performHapticFeedback(HapticFeedbackType.SegmentTick)
        picked = date.plusDays(days).toString()
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(state?.group?.name ?: stringResource(R.string.team)) },
                navigationIcon = { IconButton(onClick = { nav.back() }) { Icon(Icons.Rounded.Close, stringResource(R.string.close)) } },
                actions = {
                    if (!locked) {
                        IconButton(onClick = { move(-1) }) { Icon(Icons.AutoMirrored.Rounded.KeyboardArrowLeft, stringResource(R.string.previous_day)) }
                        IconButton(onClick = { move(1) }) { Icon(Icons.AutoMirrored.Rounded.KeyboardArrowRight, stringResource(R.string.next_day)) }
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background),
            )
        },
    ) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()), verticalArrangement = Arrangement.spacedBy(20.dp)) {
            if (locked) {
                TeamLocked()
                return@Column
            }
            Section(dayTitle(date), footer = stringResource(R.string.team_footer)) {
                AvailabilityBoard(groupId, members, loading, directory)
            }
            error?.let { Text(it, color = Syncday.colors.danger, style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(horizontal = 20.dp)) }
            if (!loading && members.isNotEmpty()) {
                FindTime(state?.group, date, moment.date, members, directory) { slot, length ->
                    nav.newEvent(date, slot.startMinute, slot.startMinute + length, groupId)
                }
            }
            Spacer(Modifier.height(24.dp))
        }
    }
}

/** The group's owner is not on Pro: what this is, plainly, since it cannot be bought here yet. */
@Composable
private fun TeamLocked() {
    Section(stringResource(R.string.team_availability)) {
        Column(Modifier.padding(vertical = 16.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(16.dp)) {
            Icon(Icons.Rounded.Groups, null, tint = Syncday.colors.accent.base, modifier = Modifier.size(44.dp))
            Text(stringResource(R.string.team_locked), textAlign = TextAlign.Center, color = Syncday.colors.neutrals.textSecondary)
            Text(stringResource(R.string.pro_on_android), textAlign = TextAlign.Center, style = MaterialTheme.typography.bodySmall, color = Syncday.colors.neutrals.textTertiary)
        }
    }
}
