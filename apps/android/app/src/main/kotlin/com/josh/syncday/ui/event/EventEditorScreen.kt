package com.josh.syncday.ui.event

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
import androidx.compose.material3.CircularProgressIndicator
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
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.domain.ScheduleRule
import com.josh.syncday.core.time.MINUTES_PER_DAY
import com.josh.syncday.core.time.minuteOfDay
import com.josh.syncday.core.time.today
import com.josh.syncday.data.db.Tables
import com.josh.syncday.data.repo.EditScope
import com.josh.syncday.data.repo.EventDetailsDraft
import com.josh.syncday.data.repo.EventDraft
import com.josh.syncday.ui.main.Nav
import com.josh.syncday.ui.root.say
import kotlinx.coroutines.launch
import java.time.LocalDate

/** The editor's working copy: the draft, the details, and what they were when it opened. */
data class EditorState(
    val draft: EventDraft,
    val details: EventDetailsDraft,
    val loaded: EventDetailsDraft,
    val rule: ScheduleRule?,
    val originalDraft: EventDraft?,
)

/** Making or changing an event, on one scrolling form. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun EventEditorScreen(container: AppContainer, nav: Nav, ruleId: String?, date: LocalDate, startMinute: Int?, endMinute: Int?, groupId: String?) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var state by remember { mutableStateOf<EditorState?>(null) }
    var missing by remember { mutableStateOf(false) }
    var busy by remember { mutableStateOf(false) }
    var error by remember { mutableStateOf<String?>(null) }
    var askScope by remember { mutableStateOf(false) }
    var askDelete by remember { mutableStateOf(false) }
    val directory by container.directory.collectAsState()
    val schedule by container.queries.schedule.collectAsState()

    LaunchedEffect(ruleId) {
        if (ruleId != null) {
            val edit = container.events.load(ruleId, date)
            if (edit == null) missing = true
            else state = EditorState(edit.draft, edit.details, edit.details, edit.rule, edit.draft)
            return@LaunchedEffect
        }
        val activities = container.store.live(Tables.activities)
        val writable = groupId?.takeIf { id -> directory.group(id)?.canWrite == true }
        val first = com.josh.syncday.core.events.activityChoices(activities, writable).minWithOrNull(compareBy({ it.sortOrder }, { it.name }))
        val settings = container.store.get(Tables.settings, directory.viewerId ?: "")
        val start = startMinute ?: if (date == today()) ((minuteOfDay() + 14) / 15 * 15).coerceAtMost(MINUTES_PER_DAY - 15) else 540
        var draft = EventDraft(
            activityId = first?.id ?: "",
            startMinute = start,
            durationMin = first?.defaultDurationMin?.coerceIn(15, 240) ?: 60,
            startDate = date,
            groupId = writable,
            reminders = settings?.defaultReminders ?: listOf(com.josh.syncday.core.domain.DefaultReminder(com.josh.syncday.core.domain.ReminderAnchor.start, -5)),
        )
        if (endMinute != null) draft = draft.withEnd(endMinute)
        state = EditorState(draft, EventDetailsDraft(), EventDetailsDraft(), null, null)
    }

    val notificationAsk = com.josh.syncday.ui.root.LocalNotificationAsk.current

    fun save(editScope: EditScope?) {
        val current = state ?: return
        busy = true
        scope.launch {
            try {
                if (current.rule == null) {
                    container.events.create(current.draft, current.details)
                } else {
                    container.events.save(current.rule.id, date, current.draft, current.details, current.loaded, editScope ?: EditScope.Series)
                }
                if (current.draft.reminders.isNotEmpty()) notificationAsk.ask()
                nav.back()
            } catch (failure: Exception) {
                error = context.say(failure)
            }
            busy = false
        }
    }

    fun requestSave() {
        val current = state ?: return
        val rule = current.rule
        val timingChanged = current.originalDraft?.let { it.startMinute != current.draft.startMinute || it.durationMin != current.draft.durationMin || it.activityId != current.draft.activityId || it.trimmedTitle != current.draft.trimmedTitle || it.priority != current.draft.priority } ?: false
        val structureChanged = current.originalDraft?.let { it.freq != current.draft.freq || it.byWeekday != current.draft.byWeekday || it.startDate != current.draft.startDate || it.groupId != current.draft.groupId || it.assigneeId != current.draft.assigneeId || it.reminders != current.draft.reminders } ?: false
        if (rule != null && rule.freq != com.josh.syncday.core.domain.Frequency.none && timingChanged && !structureChanged) askScope = true
        else save(EditScope.Series)
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(stringResource(if (ruleId == null) R.string.new_event else R.string.edit_event)) },
                navigationIcon = { IconButton(onClick = { nav.back() }) { Icon(Icons.Rounded.Close, stringResource(R.string.close)) } },
                actions = {
                    TextButton(onClick = ::requestSave, enabled = state?.draft?.canSave == true && !busy) {
                        if (busy) CircularProgressIndicator(Modifier.padding(4.dp), strokeWidth = 2.dp) else Text(stringResource(R.string.save))
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background),
            )
        },
    ) { padding ->
        val current = state
        if (missing) {
            Box(Modifier.fillMaxSize().padding(padding), contentAlignment = Alignment.Center) { Text(stringResource(R.string.event_gone)) }
            return@Scaffold
        }
        if (current == null || schedule == null) return@Scaffold
        Column(
            Modifier.fillMaxSize().padding(padding).imePadding().verticalScroll(rememberScrollState()).padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            EditorFields(
                state = current,
                date = date,
                schedule = schedule!!,
                directory = directory,
                onChange = { state = it },
                onNewActivity = { nav.activity(null, current.draft.groupId) },
            )
            error?.let { Text(it, color = MaterialTheme.colorScheme.error) }
            if (current.rule != null) {
                OutlinedButton(
                    onClick = { askDelete = true },
                    modifier = Modifier.fillMaxWidth(),
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error),
                ) { Text(stringResource(R.string.delete_event)) }
            }
            Spacer(Modifier.height(32.dp))
        }
    }

    if (askScope) {
        AlertDialog(
            onDismissRequest = { askScope = false },
            title = { Text(stringResource(R.string.this_event_repeats)) },
            text = { Text(stringResource(R.string.apply_changes_to)) },
            confirmButton = { TextButton(onClick = { askScope = false; save(EditScope.Series) }) { Text(stringResource(R.string.all_events)) } },
            dismissButton = { TextButton(onClick = { askScope = false; save(EditScope.Occurrence) }) { Text(stringResource(R.string.this_day_only)) } },
        )
    }
    if (askDelete) {
        val rule = state?.rule
        val repeats = rule?.freq != com.josh.syncday.core.domain.Frequency.none
        AlertDialog(
            onDismissRequest = { askDelete = false },
            title = { Text(stringResource(R.string.delete_event_q)) },
            text = if (repeats) ({ Text(stringResource(R.string.this_event_repeats)) }) else null,
            confirmButton = {
                TextButton(onClick = {
                    askDelete = false
                    scope.launch { rule?.let { container.events.remove(it.id, date, EditScope.Series) }; nav.back() }
                }) { Text(stringResource(if (repeats) R.string.all_events else R.string.delete), color = MaterialTheme.colorScheme.error) }
            },
            dismissButton = {
                if (repeats) TextButton(onClick = {
                    askDelete = false
                    scope.launch { rule?.let { container.events.remove(it.id, date, EditScope.Occurrence) }; nav.back() }
                }) { Text(stringResource(R.string.this_day_only)) }
                else TextButton(onClick = { askDelete = false }) { Text(stringResource(R.string.cancel)) }
            },
        )
    }
}
