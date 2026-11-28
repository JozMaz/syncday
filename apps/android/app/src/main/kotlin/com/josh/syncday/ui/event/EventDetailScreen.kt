package com.josh.syncday.ui.event

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.MoreVert
import androidx.compose.material.icons.rounded.Redo
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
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
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.core.domain.Frequency
import com.josh.syncday.core.domain.MarkOutcome
import com.josh.syncday.core.domain.checklistBranch
import com.josh.syncday.core.domain.itemsForScope
import com.josh.syncday.core.domain.markOf
import com.josh.syncday.core.events.ruleHistory
import com.josh.syncday.core.groups.canEditShared
import com.josh.syncday.core.groups.summarizeRsvp
import com.josh.syncday.core.groups.initials
import com.josh.syncday.core.notes.isRichNote
import com.josh.syncday.core.notes.noteLines
import com.josh.syncday.core.recurrence.expandDay
import com.josh.syncday.data.db.Tables
import com.josh.syncday.data.db.edit
import com.josh.syncday.ui.main.Nav
import com.josh.syncday.ui.theme.Syncday
import com.josh.syncday.ui.today.DeleteEventDialog
import com.josh.syncday.ui.today.endsAtMillis
import com.josh.syncday.ui.today.titleOf
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import java.time.LocalDate

/** One occurrence in full: mark it, see what it clashes with and who is coming, keep its note and list. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun EventDetailScreen(container: AppContainer, nav: Nav, ruleId: String, date: LocalDate) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val schedule by container.queries.schedule.collectAsState()
    val directory by container.directory.collectAsState()
    val moment by container.clock.moment.collectAsState()
    var menu by remember { mutableStateOf(false) }
    var deleting by remember { mutableStateOf(false) }

    val data = schedule
    val rule = data?.rulesById?.get(ruleId)
    val occurrence = remember(data, ruleId, date) {
        rule?.let { expandDay(listOf(it), data.overrides.filter { o -> o.ruleId == ruleId }, date).firstOrNull { it.date == date } }
    }
    val canEdit = rule != null && canEditShared(rule, directory.viewerId ?: "", directory.access)

    Scaffold(
        topBar = {
            TopAppBar(
                title = {},
                navigationIcon = { IconButton(onClick = { nav.back() }) { Icon(Icons.AutoMirrored.Rounded.ArrowBack, stringResource(R.string.back)) } },
                actions = {
                    if (canEdit) IconButton(onClick = { nav.editEvent(ruleId, date) }) { Icon(Icons.Rounded.Edit, stringResource(R.string.edit)) }
                    if (rule != null) Box {
                        IconButton(onClick = { menu = true }) { Icon(Icons.Rounded.MoreVert, null) }
                        DropdownMenu(menu, { menu = false }) {
                            DropdownMenuItem(
                                { Text(stringResource(if (canEdit) R.string.duplicate else R.string.copy_to_mine)) },
                                {
                                    menu = false
                                    occurrence?.let { o -> scope.launch { container.events.duplicate(ruleId, date, o.startMinute, o.durationMin, o.activityId, o.title, o.priority) } }
                                },
                                leadingIcon = { Icon(Icons.Rounded.ContentCopy, null) },
                            )
                            if (canEdit) DropdownMenuItem(
                                { Text(stringResource(R.string.delete), color = MaterialTheme.colorScheme.error) },
                                { menu = false; deleting = true },
                                leadingIcon = { Icon(Icons.Rounded.Delete, null, tint = MaterialTheme.colorScheme.error) },
                            )
                        }
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background),
            )
        },
    ) { padding ->
        if (data == null) return@Scaffold
        if (rule == null || occurrence == null) {
            Box(Modifier.fillMaxSize().padding(padding), contentAlignment = Alignment.Center) {
                Text(stringResource(R.string.event_gone), color = Syncday.colors.neutrals.textSecondary)
            }
            return@Scaffold
        }
        val activity = data.activity(occurrence.activityId)
        val ramp = Syncday.colors.ramp(activity?.color ?: ColorKey.graphite)
        val mark = data.marks.markOf(ruleId, date)
        val group = directory.group(rule.groupId)
        val day = remember(data, date) { data.day(date) }
        val mine = day.segments.firstOrNull { it.ruleId == ruleId && it.occurrenceDate == date }
        val others = mine?.let { day.conflicts[it.key] }.orEmpty()
        val detailScope = rule.detailsScope(date)
        val items = itemsForScope(data.checklist, ruleId, detailScope)

        Column(
            Modifier.fillMaxSize().padding(padding).imePadding().verticalScroll(rememberScrollState()).padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            DetailHero(
                rule, occurrence, activity, moment, mark,
                groupName = group?.group?.name, groupColor = group?.colour,
                assignee = rule.assigneeId?.let { if (directory.isViewer(it)) stringResource(R.string.for_you) else stringResource(R.string.for_person, directory.name(it) ?: stringResource(R.string.someone)) },
            )
            if (date <= moment.date) {
                if (mark == null) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        HoldToComplete(ramp, Modifier.weight(1f)) { scope.launch { container.marks.mark(ruleId, date, MarkOutcome.done) } }
                        TextButton(onClick = { scope.launch { container.marks.mark(ruleId, date, MarkOutcome.skipped) } }) { Text(stringResource(R.string.skip)) }
                    }
                } else {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(if (mark == MarkOutcome.done) Icons.Rounded.CheckCircle else Icons.Rounded.Redo, null, tint = ramp.base, modifier = Modifier.size(24.dp))
                        Text(stringResource(if (mark == MarkOutcome.done) R.string.done else R.string.skipped), style = MaterialTheme.typography.titleMedium, modifier = Modifier.padding(start = 10.dp).weight(1f))
                        OutlinedButton(onClick = { scope.launch { container.marks.clear(ruleId, date) } }) { Text(stringResource(R.string.undo)) }
                    }
                }
            }
            OverlapsSection(
                others,
                titleOf = { titleOf(it, data, context) },
                symbolOf = { data.activity(it.activityId).let { a -> a?.symbol to (a?.color ?: ColorKey.graphite) } },
                onOpen = { nav.event(it.ruleId, it.occurrenceDate) },
            )
            if (rule.groupId != null && group != null && group.isPro) {
                val (summary, answer) = summarizeRsvp(data.responses, ruleId, date, directory.viewerId)
                RsvpSection(
                    summary, answer,
                    nameOf = { directory.firstName(it) ?: context.getString(R.string.someone) },
                    directory = directory,
                    onAnswer = { reply -> scope.launch { container.club.answer(ruleId, date, rule.groupId!!, reply, directory.viewerId) } },
                )
            }
            FocusRow { nav.focus(ruleId, occurrence.activityId, occurrence.title ?: activity?.name, mine?.let(::endsAtMillis) ?: 0) }
            if (rule.freq != Frequency.none) {
                val history = remember(data, moment) { ruleHistory(rule, data.overrides.filter { it.ruleId == ruleId }, data.marks, moment) }
                history?.let { HistorySection(it, ramp) }
            }
            val savedNotes = if (detailScope == null) rule.notes else data.overrides.firstOrNull { it.ruleId == ruleId && it.occurrenceDate == date && !it.isDeleted }?.notes
            NoteEditor(container, ruleId, date, detailScope != null, savedNotes, canEdit)
            LiveChecklist(
                items, date, ramp, canEdit,
                onToggle = { item ->
                    val branch = checklistBranch(item, items).map { it.id }
                    scope.launch { container.checklist.setDone(branch, if (item.isDone(date)) null else date) }
                },
                onAdd = { text -> scope.launch { container.checklist.add(ruleId, detailScope, text) } },
                onRemove = { item -> scope.launch { container.checklist.remove(item.id) } },
            )
            Spacer(Modifier.height(32.dp))
        }
    }
    if (deleting) {
        val segment = schedule?.day(date)?.segments?.firstOrNull { it.ruleId == ruleId && it.occurrenceDate == date }
        if (segment != null) DeleteEventDialog(container, segment, schedule) { deleting = false; nav.back() }
        else deleting = false
    }
}

/** A plain note edits in place and saves a moment after typing stops, and again on leaving. */
@Composable
private fun NoteEditor(container: AppContainer, ruleId: String, date: LocalDate, perDay: Boolean, saved: String?, canEdit: Boolean) {
    val rich = isRichNote(saved)
    if (rich || !canEdit) {
        if (!saved.isNullOrBlank()) NoteSection(noteLines(saved), editable = false, text = "", placeholder = "") {}
        return
    }
    var text by remember(ruleId, date) { mutableStateOf(saved ?: "") }
    val latest by rememberUpdatedState(text)
    suspend fun persist(value: String) {
        val notes = value.trim().ifEmpty { null }
        if (notes == (saved?.trim()?.ifEmpty { null })) return
        if (perDay) container.events.modifyOccurrence(ruleId, date) { it.copy(notes = notes) }
        else container.store.edit(Tables.rules, ruleId) { it.copy(notes = notes) }
    }
    LaunchedEffect(text) {
        delay(800)
        persist(text)
    }
    DisposableEffect(ruleId, date) { onDispose { container.scope.launch { persist(latest) } } }
    NoteSection(emptyList(), editable = true, text = text, placeholder = stringResource(if (perDay) R.string.note_for_day else R.string.add_a_note)) { text = it }
}
