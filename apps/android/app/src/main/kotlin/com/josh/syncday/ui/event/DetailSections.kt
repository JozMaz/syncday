package com.josh.syncday.ui.event

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowRight
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Timer
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextField
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.core.domain.ChecklistItem
import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.core.domain.DaySegment
import com.josh.syncday.core.events.HistoryState
import com.josh.syncday.core.events.OccurrenceHistory
import com.josh.syncday.core.groups.RsvpAnswer
import com.josh.syncday.core.groups.RsvpSummary
import com.josh.syncday.core.notes.NoteLine
import com.josh.syncday.core.time.formatRange
import com.josh.syncday.ui.components.PersonAvatar
import com.josh.syncday.ui.components.SectionLabel
import com.josh.syncday.ui.components.SyncdayCard
import com.josh.syncday.ui.theme.MonoDigits
import com.josh.syncday.ui.theme.Ramp
import com.josh.syncday.ui.theme.Syncday
import com.josh.syncday.ui.theme.symbolIcon
import java.time.LocalDate

/** What else is happening at the same time, each opening its own detail. */
@Composable
fun OverlapsSection(others: List<DaySegment>, titleOf: (DaySegment) -> String, symbolOf: (DaySegment) -> Pair<String?, ColorKey>, onOpen: (DaySegment) -> Unit) {
    if (others.isEmpty()) return
    SectionLabel(pluralStringResource(R.plurals.overlaps_count, others.size, others.size))
    SyncdayCard(Modifier.fillMaxWidth(), padding = androidx.compose.foundation.layout.PaddingValues(0.dp)) {
        Column {
            others.forEachIndexed { index, other ->
                if (index > 0) HorizontalDivider(color = Syncday.colors.neutrals.separator, modifier = Modifier.padding(start = 56.dp))
                val (symbol, color) = symbolOf(other)
                Row(Modifier.fillMaxWidth().clickable { onOpen(other) }.padding(horizontal = 16.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(symbolIcon(symbol), null, tint = Syncday.colors.ramp(color).text, modifier = Modifier.size(22.dp))
                    Column(Modifier.padding(start = 18.dp).weight(1f)) {
                        Text(titleOf(other), style = MaterialTheme.typography.bodyLarge, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Text(formatRange(other.startMinute, other.endMinute), style = MaterialTheme.typography.bodySmall.merge(MonoDigits), color = Syncday.colors.neutrals.textSecondary)
                    }
                    Icon(Icons.AutoMirrored.Rounded.KeyboardArrowRight, null, tint = Syncday.colors.neutrals.textTertiary)
                }
            }
        }
    }
}

/** Going, maybe or not going, with who said what. */
@Composable
fun RsvpSection(summary: RsvpSummary, mine: RsvpAnswer?, nameOf: (String) -> String, directory: com.josh.syncday.data.query.Directory, onAnswer: (RsvpAnswer) -> Unit) {
    SectionLabel(stringResource(R.string.who_is_coming))
    SyncdayCard(Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
                RsvpAnswer.entries.forEachIndexed { index, answer ->
                    val count = summary[answer].size
                    SegmentedButton(selected = mine == answer, onClick = { onAnswer(answer) }, shape = SegmentedButtonDefaults.itemShape(index, 3)) {
                        Text(stringResource(when (answer) { RsvpAnswer.going -> R.string.going; RsvpAnswer.maybe -> R.string.maybe; RsvpAnswer.no -> R.string.not_going }) + if (count > 0) " $count" else "", maxLines = 1)
                    }
                }
            }
            RsvpAnswer.entries.forEach { answer ->
                val people = summary[answer]
                if (people.isEmpty()) return@forEach
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(-6.dp)) {
                    people.take(8).forEach { com.josh.syncday.ui.components.MemberAvatar(directory, it, 28.dp) }
                    Text(
                        people.joinToString(", ") { nameOf(it) }, style = MaterialTheme.typography.bodySmall,
                        color = Syncday.colors.neutrals.textSecondary, maxLines = 1, overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.padding(start = 14.dp),
                    )
                }
            }
        }
    }
}

@Composable
fun FocusRow(onOpen: () -> Unit) {
    SyncdayCard(Modifier.fillMaxWidth(), padding = androidx.compose.foundation.layout.PaddingValues(0.dp)) {
        Row(Modifier.fillMaxWidth().clickable(onClick = onOpen).padding(horizontal = 16.dp, vertical = 14.dp), verticalAlignment = Alignment.CenterVertically) {
            Icon(Icons.Rounded.Timer, null, tint = Syncday.colors.ramp(ColorKey.coral).base)
            Text(stringResource(R.string.focus), style = MaterialTheme.typography.bodyLarge, modifier = Modifier.padding(start = 16.dp).weight(1f))
            Icon(Icons.AutoMirrored.Rounded.KeyboardArrowRight, null, tint = Syncday.colors.neutrals.textTertiary)
        }
    }
}

/** The last repeats as dots: done, skipped or missed, with the streak and the share done. */
@Composable
fun HistorySection(history: OccurrenceHistory, ramp: Ramp) {
    if (history.entries.isEmpty()) return
    SectionLabel(stringResource(R.string.history))
    SyncdayCard(Modifier.fillMaxWidth()) {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                history.entries.forEach { entry ->
                    val n = Syncday.colors.neutrals
                    Box(
                        Modifier.size(18.dp).clip(CircleShape).then(
                            when (entry.state) {
                                HistoryState.Done -> Modifier.background(ramp.base)
                                HistoryState.Skipped -> Modifier.border(2.dp, ramp.border, CircleShape)
                                HistoryState.Missed -> Modifier.background(n.surfaceSunken)
                            },
                        ),
                        contentAlignment = Alignment.Center,
                    ) { if (entry.state == HistoryState.Done) Icon(Icons.Rounded.Check, null, tint = ramp.onBase, modifier = Modifier.size(12.dp)) }
                }
            }
            Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                Text(stringResource(R.string.in_a_row, history.streak), style = MaterialTheme.typography.labelLarge)
                history.doneRate?.let { Text(stringResource(R.string.percent_done, (it * 100).toInt()), style = MaterialTheme.typography.labelLarge, color = Syncday.colors.neutrals.textSecondary) }
            }
        }
    }
}

/** A note: plain text can be edited here; a formatted one from iPhone is shown as written. */
@Composable
fun NoteSection(lines: List<NoteLine>, editable: Boolean, text: String, placeholder: String, onChange: (String) -> Unit) {
    SectionLabel(stringResource(R.string.note))
    if (editable) {
        OutlinedTextField(
            value = text,
            onValueChange = onChange,
            placeholder = { Text(placeholder) },
            modifier = Modifier.fillMaxWidth(),
            minLines = 2,
            shape = MaterialTheme.shapes.medium,
            keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences),
            colors = TextFieldDefaults.colors(
                focusedContainerColor = MaterialTheme.colorScheme.surfaceContainerLowest,
                unfocusedContainerColor = MaterialTheme.colorScheme.surfaceContainerLowest,
                unfocusedIndicatorColor = Color.Transparent,
            ),
        )
    } else {
        SyncdayCard(Modifier.fillMaxWidth()) {
            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                lines.forEach { line ->
                    Text(
                        line.text,
                        style = when (line.style) {
                            "title" -> MaterialTheme.typography.titleLarge
                            "heading" -> MaterialTheme.typography.titleMedium
                            "subheading" -> MaterialTheme.typography.titleSmall
                            "code" -> MaterialTheme.typography.bodyMedium.copy(fontFamily = androidx.compose.ui.text.font.FontFamily.Monospace)
                            else -> MaterialTheme.typography.bodyLarge
                        },
                        modifier = Modifier.padding(start = (line.indent * 16).dp),
                    )
                }
            }
        }
    }
}

/** The checklist for this occurrence: ticking a line ticks its sub-tasks; new lines are added at the end. */
@Composable
fun LiveChecklist(items: List<ChecklistItem>, date: LocalDate, ramp: Ramp, canEdit: Boolean, onToggle: (ChecklistItem) -> Unit, onAdd: (String) -> Unit, onRemove: (ChecklistItem) -> Unit) {
    if (items.isEmpty() && !canEdit) return
    val done = items.count { it.isDone(date) }
    SectionLabel(stringResource(R.string.checklist) + if (items.isNotEmpty()) " · " + stringResource(R.string.checklist_progress, done, items.size) else "")
    SyncdayCard(Modifier.fillMaxWidth(), padding = androidx.compose.foundation.layout.PaddingValues(vertical = 4.dp)) {
        Column {
            items.forEach { item ->
                val checked = item.isDone(date)
                Row(
                    Modifier.fillMaxWidth().clickable { onToggle(item) }.padding(start = (16 + item.level * 20).dp, end = 4.dp, top = 6.dp, bottom = 6.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Box(
                        Modifier.size(24.dp).clip(CircleShape).then(if (checked) Modifier.background(ramp.base) else Modifier.border(2.dp, ramp.border, CircleShape)),
                        contentAlignment = Alignment.Center,
                    ) { if (checked) Icon(Icons.Rounded.Check, null, tint = ramp.onBase, modifier = Modifier.size(16.dp)) }
                    Text(
                        item.text, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.padding(start = 12.dp).weight(1f),
                        textDecoration = if (checked) TextDecoration.LineThrough else null,
                        color = if (checked) Syncday.colors.neutrals.textTertiary else Syncday.colors.neutrals.text,
                    )
                    if (canEdit) IconButton(onClick = { onRemove(item) }) { Icon(Icons.Rounded.Close, stringResource(R.string.remove), tint = Syncday.colors.neutrals.textTertiary, modifier = Modifier.size(18.dp)) }
                }
            }
            if (canEdit) {
                var draft by remember { mutableStateOf("") }
                Row(Modifier.fillMaxWidth().padding(start = 12.dp, end = 4.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Rounded.Add, null, tint = Syncday.colors.accent.text, modifier = Modifier.size(22.dp))
                    TextField(
                        value = draft,
                        onValueChange = { draft = it },
                        placeholder = { Text(stringResource(R.string.add_item)) },
                        singleLine = true,
                        modifier = Modifier.weight(1f),
                        colors = TextFieldDefaults.colors(
                            focusedContainerColor = Color.Transparent, unfocusedContainerColor = Color.Transparent,
                            focusedIndicatorColor = Color.Transparent, unfocusedIndicatorColor = Color.Transparent,
                        ),
                        keyboardOptions = KeyboardOptions(capitalization = KeyboardCapitalization.Sentences, imeAction = ImeAction.Done),
                        keyboardActions = KeyboardActions(onDone = {
                            if (draft.isNotBlank()) onAdd(draft)
                            draft = ""
                        }),
                    )
                }
            }
        }
    }
}
