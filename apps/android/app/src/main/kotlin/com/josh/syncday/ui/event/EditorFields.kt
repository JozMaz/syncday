package com.josh.syncday.ui.event

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.FormatIndentIncrease
import androidx.compose.material.icons.rounded.Group
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.core.auth.TextLimit
import com.josh.syncday.core.auth.clipped
import com.josh.syncday.core.domain.ChecklistDraft
import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.core.domain.DefaultReminder
import com.josh.syncday.core.domain.DetailScope
import com.josh.syncday.core.domain.Priority
import com.josh.syncday.core.domain.ReminderAnchor
import com.josh.syncday.core.events.RepeatChoice
import com.josh.syncday.core.events.RepeatMode
import com.josh.syncday.core.events.activityChoices
import com.josh.syncday.core.events.reminderOffsetLadder
import com.josh.syncday.core.recurrence.expandDay
import com.josh.syncday.core.time.formatMinutes
import com.josh.syncday.core.time.formatRange
import com.josh.syncday.core.timeline.Slot
import com.josh.syncday.core.timeline.conflictsWithSlot
import com.josh.syncday.core.timeline.segmentsForDay
import com.josh.syncday.data.query.Directory
import com.josh.syncday.data.query.Schedule
import com.josh.syncday.data.repo.DetailsLayer
import com.josh.syncday.ui.components.SectionLabel
import com.josh.syncday.ui.components.SymbolTile
import com.josh.syncday.ui.components.SyncdayCard
import com.josh.syncday.ui.duration
import com.josh.syncday.ui.shortDayTitle
import com.josh.syncday.ui.theme.MonoDigits
import com.josh.syncday.ui.theme.Syncday
import com.josh.syncday.ui.theme.symbolIcon
import java.time.LocalDate

@OptIn(ExperimentalLayoutApi::class, ExperimentalMaterial3Api::class)
@Composable
fun EditorFields(
    state: EditorState,
    date: LocalDate,
    schedule: Schedule,
    directory: Directory,
    onChange: (EditorState) -> Unit,
    onNewActivity: () -> Unit,
) {
    val context = LocalContext.current
    val draft = state.draft
    fun set(change: (com.josh.syncday.data.repo.EventDraft) -> com.josh.syncday.data.repo.EventDraft) = onChange(state.copy(draft = change(draft)))
    val activities = schedule.activities.values.filter { !it.isDeleted }
    val choices = activityChoices(activities, draft.groupId).sortedWith(compareBy({ it.groupId == null }, { it.sortOrder }, { it.name }))
    val selected = schedule.activity(draft.activityId)
    val ramp = Syncday.colors.ramp(selected?.color ?: ColorKey.graphite)
    var picker by remember { mutableStateOf<String?>(null) }

    // Preview
    SyncdayCard(Modifier.fillMaxWidth(), color = ramp.soft, shape = RoundedCornerShape(18.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Icon(symbolIcon(selected?.symbol), null, tint = ramp.text, modifier = Modifier.size(22.dp))
            Column(Modifier.padding(start = 12.dp).weight(1f)) {
                Text(draft.trimmedTitle ?: selected?.name ?: stringResource(R.string.untitled), style = MaterialTheme.typography.titleMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                Text("${formatRange(draft.startMinute, draft.startMinute + draft.durationMin)} · ${duration(draft.durationMin)}", style = MaterialTheme.typography.bodySmall.merge(MonoDigits), color = Syncday.colors.neutrals.textSecondary)
            }
        }
    }

    OutlinedTextField(
        value = draft.title,
        onValueChange = { value -> set { it.copy(title = value.clipped(TextLimit.TITLE)) } },
        placeholder = { Text(selected?.name ?: stringResource(R.string.untitled)) },
        modifier = Modifier.fillMaxWidth(),
        singleLine = true,
        shape = MaterialTheme.shapes.small,
        keyboardOptions = androidx.compose.foundation.text.KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
    )

    // Shared with, and who it is for
    val writable = directory.writable
    if (writable.isNotEmpty() || draft.groupId != null) {
        PickerRow(
            label = stringResource(R.string.shared_with),
            value = directory.groupName(draft.groupId) ?: stringResource(R.string.only_me),
            icon = if (draft.groupId == null) Icons.Rounded.Person else Icons.Rounded.Group,
            options = listOf<Pair<String?, String>>(null to stringResource(R.string.only_me)) + writable.map { it.group.id to it.group.name },
        ) { id -> set { it.copy(groupId = id, assigneeId = null) } }
        val group = directory.group(draft.groupId)
        if (group != null) {
            PickerRow(
                label = stringResource(R.string.for_),
                value = draft.assigneeId?.let { directory.name(it) } ?: stringResource(R.string.everyone),
                icon = Icons.Rounded.Person,
                options = listOf<Pair<String?, String>>(null to stringResource(R.string.everyone)) + group.members.map { it.userId to (directory.name(it.userId) ?: stringResource(R.string.someone)) },
            ) { id -> set { it.copy(assigneeId = id) } }
        }
    }

    // Activity
    SectionLabel(stringResource(R.string.activity), Modifier.padding(top = 0.dp))
    FlowRow(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp), maxItemsInEachRow = 5) {
        ActivityTile(stringResource(R.string.new_), null, null, false, Modifier.weight(1f), onNewActivity)
        choices.forEach { activity ->
            ActivityTile(activity.name, activity.symbol, activity.color, activity.id == draft.activityId, Modifier.weight(1f)) {
                set { it.copy(activityId = activity.id) }
            }
        }
        repeat((5 - (choices.size + 1) % 5) % 5) { Spacer(Modifier.weight(1f)) }
    }

    SyncdayCard(Modifier.fillMaxWidth(), padding = androidx.compose.foundation.layout.PaddingValues(horizontal = 16.dp, vertical = 4.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f).padding(vertical = 8.dp)) {
                Text(stringResource(R.string.high_priority), style = MaterialTheme.typography.bodyLarge)
                Text(stringResource(R.string.high_priority_hint), style = MaterialTheme.typography.bodySmall, color = Syncday.colors.neutrals.textSecondary)
            }
            Switch(draft.priority == Priority.high, { on -> set { it.copy(priority = if (on) Priority.high else Priority.none) } })
        }
    }

    // When
    SectionLabel(stringResource(R.string.when_))
    SyncdayCard(Modifier.fillMaxWidth(), padding = androidx.compose.foundation.layout.PaddingValues(0.dp)) {
        Column {
            ValueRow(stringResource(R.string.starts), formatMinutes(draft.startMinute)) { picker = "start" }
            HorizontalDivider(color = Syncday.colors.neutrals.separator, modifier = Modifier.padding(start = 16.dp))
            ValueRow(stringResource(R.string.ends), formatMinutes(draft.endMinute)) { picker = "end" }
            HorizontalDivider(color = Syncday.colors.neutrals.separator, modifier = Modifier.padding(start = 16.dp))
            ValueRow(stringResource(R.string.date), shortDayTitle(draft.startDate)) { picker = "date" }
            Row(
                Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(horizontal = 12.dp, vertical = 6.dp),
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                listOf(15, 30, 45, 60, 90, 120).forEach { minutes ->
                    FilterChip(
                        selected = draft.durationMin == minutes,
                        onClick = { set { it.copy(durationMin = minutes) } },
                        label = { Text(duration(minutes), maxLines = 1) },
                    )
                }
            }
        }
    }
    val clashes = androidx.compose.runtime.remember(schedule, draft.startDate, draft.startMinute, draft.durationMin, state.rule?.id) {
        val day = segmentsForDay(expandDay(schedule.rules, schedule.overrides, draft.startDate), draft.startDate)
        conflictsWithSlot(Slot(draft.startMinute, minOf(1440, draft.startMinute + draft.durationMin), state.rule?.id), day)
    }
    clashes.firstOrNull()?.let { first ->
        val title = first.title ?: schedule.activity(first.activityId)?.name ?: stringResource(R.string.untitled)
        Text(
            if (clashes.size > 1) context.resources.getQuantityString(R.plurals.overlaps_more, clashes.size - 1, title, clashes.size - 1) else stringResource(R.string.overlaps_with, title),
            color = Syncday.colors.danger, style = MaterialTheme.typography.bodySmall, modifier = Modifier.padding(horizontal = 4.dp),
        )
    }

    // Repeat
    SectionLabel(stringResource(R.string.repeat))
    val mode = RepeatMode.of(draft.freq)
    SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
        RepeatMode.entries.forEachIndexed { index, option ->
            SegmentedButton(
                selected = mode == option,
                onClick = { set { it.withRepeat(RepeatChoice.mode(option)) } },
                shape = SegmentedButtonDefaults.itemShape(index, RepeatMode.entries.size),
            ) {
                Text(stringResource(when (option) { RepeatMode.Once -> R.string.once; RepeatMode.Days -> R.string.repeats; RepeatMode.Monthly -> R.string.monthly }))
            }
        }
    }
    if (mode == RepeatMode.Days) {
        WeekdayToggles(draft.repeatChoice.days(draft.startDate)) { mask -> set { it.withRepeat(RepeatChoice.days(mask)) } }
        Text(context.describeDays(draft.repeatChoice.days(draft.startDate)), style = MaterialTheme.typography.bodySmall, color = Syncday.colors.neutrals.textSecondary, modifier = Modifier.padding(horizontal = 4.dp))
    }

    // Reminders
    SectionLabel(stringResource(R.string.reminders))
    FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
        FilterChip(selected = draft.reminders.isEmpty(), onClick = { set { it.copy(reminders = emptyList()) } }, label = { Text(stringResource(R.string.none)) })
        reminderOffsetLadder.forEach { offset ->
            val on = draft.reminders.any { it.offsetMin == offset }
            FilterChip(
                selected = on,
                onClick = {
                    set { d ->
                        val next = if (on) d.reminders.filter { it.offsetMin != offset } else d.reminders + DefaultReminder(ReminderAnchor.start, offset)
                        d.copy(reminders = next.sortedByDescending { it.offsetMin })
                    }
                },
                label = { Text(context.describeReminder(offset)) },
            )
        }
    }
    Text(
        stringResource(if (draft.groupId != null && draft.assigneeId != null) R.string.reminders_assignee_hint else R.string.reminders_hint),
        style = MaterialTheme.typography.bodySmall, color = Syncday.colors.neutrals.textSecondary, modifier = Modifier.padding(horizontal = 4.dp),
    )

    // Details
    val repeats = draft.repeats
    val detailScope = state.details.editedScope(draft.freq)
    if (repeats) {
        SectionLabel(stringResource(R.string.details_apply_to))
        SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
            listOf(DetailScope.series, DetailScope.day).forEachIndexed { index, option ->
                SegmentedButton(
                    selected = state.details.scope == option,
                    onClick = { onChange(state.copy(details = state.details.copy(scope = option))) },
                    shape = SegmentedButtonDefaults.itemShape(index, 2),
                ) { Text(stringResource(if (option == DetailScope.series) R.string.every_repeat else R.string.this_day_only)) }
            }
        }
        Text(
            if (state.details.scope == DetailScope.series) stringResource(R.string.series_details_hint) else stringResource(R.string.day_details_hint, shortDayTitle(date)),
            style = MaterialTheme.typography.bodySmall, color = Syncday.colors.neutrals.textSecondary, modifier = Modifier.padding(horizontal = 4.dp),
        )
    }
    val layer = state.details[detailScope]
    fun setLayer(next: DetailsLayer) = onChange(state.copy(details = state.details.with(detailScope, next)))
    SectionLabel(stringResource(R.string.note))
    OutlinedTextField(
        value = layer.notes,
        onValueChange = { setLayer(layer.copy(notes = it.clipped(TextLimit.NOTES))) },
        placeholder = { Text(stringResource(if (detailScope == DetailScope.day) R.string.note_for_day else R.string.add_a_note)) },
        modifier = Modifier.fillMaxWidth(),
        minLines = 3,
        shape = MaterialTheme.shapes.small,
        keyboardOptions = androidx.compose.foundation.text.KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
    )
    SectionLabel(stringResource(R.string.checklist))
    ChecklistEditor(layer.checklist) { setLayer(layer.copy(checklist = it)) }

    when (picker) {
        "start" -> TimeDialog(draft.startMinute, { minute -> set { it.copy(startMinute = minute) } }) { picker = null }
        "end" -> TimeDialog(draft.endMinute, { minute -> set { it.withEnd(minute) } }) { picker = null }
        "date" -> DateDialog(draft.startDate, { day -> set { it.copy(startDate = day) } }) { picker = null }
    }
}

@Composable
private fun ActivityTile(name: String, symbol: String?, color: ColorKey?, selected: Boolean, modifier: Modifier, onClick: () -> Unit) {
    val ramp = color?.let { Syncday.colors.ramp(it) }
    Column(
        modifier.clip(RoundedCornerShape(14.dp)).clickable(onClick = onClick)
            .background(if (selected && ramp != null) ramp.soft else androidx.compose.ui.graphics.Color.Transparent)
            .padding(vertical = 8.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        if (ramp == null) {
            Surface(shape = RoundedCornerShape(12.dp), color = MaterialTheme.colorScheme.surfaceContainerHighest, modifier = Modifier.size(44.dp)) {
                Box(contentAlignment = Alignment.Center) { Icon(Icons.Rounded.Add, null, tint = Syncday.colors.accent.text) }
            }
        } else {
            Surface(shape = RoundedCornerShape(12.dp), color = if (selected) ramp.base else ramp.soft, border = if (selected) null else BorderStroke(1.dp, ramp.border), modifier = Modifier.size(44.dp)) {
                Box(contentAlignment = Alignment.Center) { Icon(symbolIcon(symbol), null, tint = if (selected) ramp.onBase else ramp.text, modifier = Modifier.size(24.dp)) }
            }
        }
        Text(name, style = MaterialTheme.typography.labelSmall, maxLines = 1, overflow = TextOverflow.Ellipsis, textAlign = TextAlign.Center, modifier = Modifier.padding(top = 4.dp, start = 2.dp, end = 2.dp))
    }
}

@Composable
private fun ValueRow(label: String, value: String, onClick: () -> Unit) {
    Row(Modifier.fillMaxWidth().clickable(onClick = onClick).padding(horizontal = 16.dp, vertical = 14.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(label, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
        Text(value, style = MaterialTheme.typography.bodyLarge.merge(MonoDigits), color = Syncday.colors.accent.text)
    }
}

/** A labelled row that opens a menu of choices. */
@Composable
private fun <T> PickerRow(label: String, value: String, icon: androidx.compose.ui.graphics.vector.ImageVector, options: List<Pair<T, String>>, onPick: (T) -> Unit) {
    var open by remember { mutableStateOf(false) }
    SyncdayCard(Modifier.fillMaxWidth(), padding = androidx.compose.foundation.layout.PaddingValues(0.dp)) {
        Box {
            Row(Modifier.fillMaxWidth().clickable { open = true }.padding(horizontal = 16.dp, vertical = 14.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(icon, null, tint = Syncday.colors.neutrals.textSecondary, modifier = Modifier.size(20.dp))
                Text(label, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.padding(start = 12.dp).weight(1f))
                Text(value, style = MaterialTheme.typography.bodyLarge, color = Syncday.colors.accent.text, maxLines = 1, overflow = TextOverflow.Ellipsis)
            }
            DropdownMenu(open, { open = false }) {
                options.forEach { (key, text) -> DropdownMenuItem({ Text(text) }, { open = false; onPick(key) }) }
            }
        }
    }
}

/** The checklist while editing: lines can be typed, indented into sub-tasks and removed. */
@Composable
fun ChecklistEditor(lines: List<ChecklistDraft>, onChange: (List<ChecklistDraft>) -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        lines.forEachIndexed { index, line ->
            Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(start = (line.indent * 20).dp)) {
                OutlinedTextField(
                    value = line.text,
                    onValueChange = { text -> onChange(lines.toMutableList().also { it[index] = line.copy(text = text.clipped(TextLimit.CHECKLIST_TEXT)) }) },
                    placeholder = { Text(stringResource(R.string.item)) },
                    modifier = Modifier.weight(1f),
                    singleLine = true,
                    shape = MaterialTheme.shapes.small,
                    colors = TextFieldDefaults.colors(),
                )
                val maxIndent = if (index == 0) 0 else minOf(3, lines[index - 1].indent + 1)
                IconButton(onClick = {
                    val next = if (line.indent < maxIndent) line.indent + 1 else 0
                    onChange(lines.toMutableList().also { it[index] = line.copy(indent = next) })
                }, enabled = index > 0) { Icon(Icons.Rounded.FormatIndentIncrease, stringResource(R.string.make_subtask)) }
                IconButton(onClick = { onChange(lines.filterIndexed { i, _ -> i != index }) }) { Icon(Icons.Rounded.Close, stringResource(R.string.remove)) }
            }
        }
        TextButton(onClick = { onChange(lines + ChecklistDraft(text = "")) }) {
            Icon(Icons.Rounded.Add, null)
            Spacer(Modifier.width(6.dp))
            Text(stringResource(R.string.add_item))
        }
    }
}
