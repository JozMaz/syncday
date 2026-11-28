package com.josh.syncday.ui.habits

import androidx.compose.animation.animateContentSize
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
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.auth.TextLimit
import com.josh.syncday.core.auth.clipped
import com.josh.syncday.core.domain.Plan
import com.josh.syncday.core.habits.HabitAudience
import com.josh.syncday.core.habits.HabitDraft
import com.josh.syncday.core.habits.waterPreset
import com.josh.syncday.core.plan.canAddPersonalHabit
import com.josh.syncday.data.db.Tables
import com.josh.syncday.data.query.Directory
import com.josh.syncday.ui.components.ColorSwatches
import com.josh.syncday.ui.components.Section
import com.josh.syncday.ui.components.IconField
import com.josh.syncday.ui.components.SymbolTile
import com.josh.syncday.ui.main.Nav
import com.josh.syncday.ui.root.FormField
import com.josh.syncday.ui.root.LocalNotificationAsk
import kotlinx.coroutines.launch

/** A shared goal rides on the group owner's plan, a personal one on the viewer's; one already set up can always change. */
private fun canSaveHabit(audience: HabitAudience, directory: Directory, plan: Plan, isNew: Boolean, personalCount: Int): Boolean {
    val groupId = audience.groupId ?: return !isNew || canAddPersonalHabit(plan, personalCount)
    return directory.group(groupId)?.isPro ?: false
}

/**
 * Sets up a new goal or changes one. Saving a goal the plan does not cover
 * explains itself instead, keeping what was typed.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HabitEditorScreen(container: AppContainer, nav: Nav, habitId: String?, groupId: String?) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val haptics = LocalHapticFeedback.current
    val ask = LocalNotificationAsk.current
    val directory by container.directory.collectAsState()
    val account by container.session.account.collectAsState()
    val habits by container.queries.habits.collectAsState()
    val settingsRows by container.queries.settings.collectAsState()
    val weekStart = settingsRows.firstOrNull { it.id == account?.id }?.weekStart ?: 1
    var draft by remember { mutableStateOf(waterPreset.copy(name = presetName(context, waterPreset))) }
    var audience by remember { mutableStateOf(HabitAudience(groupId)) }
    var loaded by rememberSaveable { mutableStateOf(habitId == null) }
    var locked by remember { mutableStateOf(false) }
    var deleting by remember { mutableStateOf(false) }
    val isNew = habitId == null

    LaunchedEffect(habitId) {
        if (habitId == null || loaded) return@LaunchedEffect
        container.store.get(Tables.habits, habitId)?.let { habit ->
            draft = habit.draft
            audience = HabitAudience(habit.groupId, habit.assigneeId)
        }
        loaded = true
    }

    fun save() {
        val personalCount = habits.count { it.groupId == null && !it.isArchived }
        if (!canSaveHabit(audience, directory, account?.plan ?: Plan.free, isNew, personalCount)) {
            locked = true
            return
        }
        val (saving, who) = draft to audience
        scope.launch {
            if (habitId == null) container.habits.create(saving, who) else container.habits.update(habitId, saving, who)
            haptics.performHapticFeedback(HapticFeedbackType.Confirm)
            if (saving.remindEveryMin != null) ask.ask()
            nav.back()
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(stringResource(if (isNew) R.string.new_habit else R.string.edit_habit)) },
                navigationIcon = { IconButton(onClick = { nav.back() }) { Icon(Icons.Rounded.Close, stringResource(R.string.close)) } },
                actions = { TextButton(onClick = ::save, enabled = draft.isComplete) { Text(stringResource(R.string.save)) } },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background),
            )
        },
    ) { padding ->
        if (!loaded) return@Scaffold
        Column(
            Modifier.fillMaxSize().padding(padding).imePadding().verticalScroll(rememberScrollState()).animateContentSize(),
            verticalArrangement = Arrangement.spacedBy(20.dp),
        ) {
            Box(Modifier.fillMaxWidth().padding(top = 8.dp), contentAlignment = Alignment.Center) { SymbolTile(draft.symbol, draft.color, size = 72.dp) }
            if (isNew) Section(stringResource(R.string.start_from), padded = false) { PresetChips(draft.name) { draft = it } }
            FormField(
                draft.name, { draft = draft.copy(name = it.clipped(TextLimit.NAME)) }, stringResource(R.string.name),
                Modifier.fillMaxWidth().padding(horizontal = 16.dp), placeholder = stringResource(R.string.habit_name_hint),
                capitalization = KeyboardCapitalization.Sentences, imeAction = ImeAction.Done,
            )
            AudienceField(audience, directory) { audience = it }
            GoalFields(draft) { draft = it }
            DaysField(draft.byWeekday, weekStart) { draft = draft.copy(byWeekday = it) }
            ReminderFields(draft) { draft = it }
            Section(stringResource(R.string.look)) {
                ColorSwatches(draft.color) { draft = draft.copy(color = it) }
                IconField(draft.symbol, draft.color) { draft = draft.copy(symbol = it) }
            }
            if (!isNew) OutlinedButton(
                onClick = { deleting = true }, modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp),
                colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error),
            ) { Text(stringResource(R.string.delete_habit)) }
            Spacer(Modifier.height(24.dp))
        }
    }

    if (locked) ProDialog(stringResource(R.string.habit_limit)) { locked = false }
    if (deleting && habitId != null) {
        AlertDialog(
            onDismissRequest = { deleting = false },
            title = { Text(stringResource(R.string.delete_habit_q)) },
            confirmButton = {
                TextButton(onClick = { deleting = false; scope.launch { container.habits.delete(habitId); nav.back() } }) {
                    Text(stringResource(R.string.delete_habit), color = MaterialTheme.colorScheme.error)
                }
            },
            dismissButton = { TextButton(onClick = { deleting = false }) { Text(stringResource(R.string.cancel)) } },
        )
    }
}
