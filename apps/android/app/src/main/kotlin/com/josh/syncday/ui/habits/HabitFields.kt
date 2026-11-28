package com.josh.syncday.ui.habits

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.core.habits.HabitAudience
import com.josh.syncday.core.habits.HabitDraft
import com.josh.syncday.core.habits.HabitKind
import com.josh.syncday.core.habits.HabitUnit
import com.josh.syncday.core.habits.habitPresets
import com.josh.syncday.core.time.WeekdayMask
import com.josh.syncday.core.time.formatMinutes
import com.josh.syncday.data.query.Directory
import com.josh.syncday.ui.components.ChipRow
import com.josh.syncday.ui.components.GroupDot
import com.josh.syncday.ui.components.Section
import com.josh.syncday.ui.components.Segmented
import com.josh.syncday.ui.components.MemberAvatar
import com.josh.syncday.ui.duration
import com.josh.syncday.ui.event.TimeDialog
import com.josh.syncday.ui.event.WeekdayToggles
import com.josh.syncday.ui.habitAmount
import com.josh.syncday.ui.theme.MonoDigits
import com.josh.syncday.ui.theme.Syncday
import com.josh.syncday.ui.theme.symbolIcon
import java.text.NumberFormat

/** A preset's name in the person's language; it is saved as the new habit's name, as on iPhone. */
fun presetName(context: android.content.Context, preset: HabitDraft): String = when (preset.name) {
    "Water" -> context.getString(R.string.habit_water)
    "Steps" -> context.getString(R.string.unit_steps)
    "Reading" -> context.getString(R.string.habit_reading)
    "Meditation" -> context.getString(R.string.habit_meditation)
    "Stretch" -> context.getString(R.string.habit_stretch)
    else -> preset.name
}

/** Ready-made goals to start from; picking one fills in the whole form. */
@Composable
fun PresetChips(selected: String, onPick: (HabitDraft) -> Unit) {
    val context = LocalContext.current
    ChipRow {
        habitPresets.forEach { preset ->
            val name = presetName(context, preset)
            val ramp = Syncday.colors.ramp(preset.color)
            FilterChip(
                selected = name == selected,
                onClick = { onPick(preset.copy(name = name)) },
                label = { Text(name) },
                leadingIcon = { Icon(symbolIcon(preset.symbol), null, tint = ramp.text, modifier = Modifier.size(18.dp)) },
                colors = FilterChipDefaults.filterChipColors(selectedContainerColor = ramp.soft),
            )
        }
    }
}

/** Who a goal is for: just me, everyone in a group, or one person in it. Only groups the viewer may add to. */
@Composable
fun AudienceField(audience: HabitAudience, directory: Directory, onChange: (HabitAudience) -> Unit) {
    val groups = directory.writable
    if (groups.isEmpty()) return
    Section(stringResource(R.string.for_whom), footer = stringResource(R.string.for_whom_hint), padded = false) {
        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
            ChipRow {
                AudienceChip(audience.groupId == null, { onChange(HabitAudience()) }, stringResource(R.string.just_me)) {
                    Icon(Icons.Rounded.Person, null, Modifier.size(16.dp))
                }
                groups.forEach { state ->
                    AudienceChip(audience.groupId == state.group.id && audience.assigneeId == null, { onChange(HabitAudience(state.group.id)) }, stringResource(R.string.everyone_in, state.group.name)) {
                        GroupDot(state.colour)
                    }
                }
            }
            val groupId = audience.groupId
            if (groupId != null) {
                ChipRow {
                    directory.group(groupId)?.members.orEmpty().forEach { member ->
                        AudienceChip(audience.assigneeId == member.userId, { onChange(HabitAudience(groupId, member.userId)) }, directory.name(member.userId) ?: "") {
                            MemberAvatar(directory, member.userId, 18.dp)
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun AudienceChip(selected: Boolean, onClick: () -> Unit, label: String, leading: @Composable () -> Unit) {
    val accent = Syncday.colors.accent
    FilterChip(
        selected = selected, onClick = onClick,
        label = { Text(label, maxLines = 1, overflow = TextOverflow.Ellipsis) },
        leadingIcon = leading,
        colors = FilterChipDefaults.filterChipColors(selectedContainerColor = accent.soft),
        border = FilterChipDefaults.filterChipBorder(true, selected, selectedBorderColor = accent.base, selectedBorderWidth = 1.dp),
    )
}

private val waterTargets = listOf(1500, 2000, 2500, 3000)
private val glassSizes = listOf(150, 200, 250, 330, 500)
private val counterUnits = HabitUnit.entries.filter { it != HabitUnit.ml }

/** How much a day's goal is and what one tap adds. A tick a day has nothing to set. */
@Composable
fun GoalFields(draft: HabitDraft, onChange: (HabitDraft) -> Unit) {
    val context = LocalContext.current
    when (draft.kind) {
        HabitKind.check -> Unit
        HabitKind.water -> Section(stringResource(R.string.goal)) {
            Segmented(stringResource(R.string.daily_goal), draft.target, waterTargets, { context.habitAmount(it, HabitUnit.ml) }) { onChange(draft.copy(target = it)) }
            Segmented(stringResource(R.string.glass_size), draft.step, glassSizes, { context.habitAmount(it, HabitUnit.ml) }) { onChange(draft.copy(step = it)) }
        }
        HabitKind.counter -> Section(stringResource(R.string.goal)) {
            Segmented(stringResource(R.string.unit), draft.unit, counterUnits, { unitTitle(context, it) }) { onChange(draft.copy(unit = it)) }
            NumberRow(stringResource(R.string.daily_goal), draft.target) { onChange(draft.copy(target = it)) }
            NumberRow(stringResource(R.string.per_tap), draft.step) { onChange(draft.copy(step = it)) }
        }
    }
}

private fun unitTitle(context: android.content.Context, unit: HabitUnit) = when (unit) {
    HabitUnit.ml -> "ml"
    HabitUnit.steps -> context.getString(R.string.unit_steps)
    HabitUnit.min -> context.getString(R.string.unit_min)
    HabitUnit.pages -> context.getString(R.string.unit_pages)
    HabitUnit.times -> context.getString(R.string.unit_times)
}

/** Every day is stored as no mask at all, the same as a habit from before days existed. */
@Composable
fun DaysField(byWeekday: WeekdayMask?, weekStart: Int, onChange: (WeekdayMask?) -> Unit) {
    Section(stringResource(R.string.days_title), footer = stringResource(R.string.habit_days_hint)) {
        WeekdayToggles(byWeekday ?: WeekdayMask.ALL, weekStart) { onChange(if (it == WeekdayMask.ALL) null else it) }
    }
}

private val intervals = listOf(30, 60, 90, 120, 180)
private const val DEFAULT_INTERVAL = 90

/** Nudges at a steady pace inside a daily window. */
@Composable
fun ReminderFields(draft: HabitDraft, onChange: (HabitDraft) -> Unit) {
    val context = LocalContext.current
    var picking by remember { mutableStateOf<Boolean?>(null) }
    Section(stringResource(R.string.reminders), footer = stringResource(R.string.habit_reminders_hint)) {
        Row(Modifier.fillMaxWidth(), verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
            Text(stringResource(R.string.remind_me), style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
            androidx.compose.material3.Switch(draft.remindEveryMin != null, { on -> onChange(draft.copy(remindEveryMin = if (on) DEFAULT_INTERVAL else null)) })
        }
        val every = draft.remindEveryMin
        if (every != null) {
            Segmented(stringResource(R.string.every), every, intervals, { everyLabel(context, it) }) { onChange(draft.copy(remindEveryMin = it)) }
            TimeRow(stringResource(R.string.from_), draft.windowFrom) { picking = true }
            TimeRow(stringResource(R.string.until), draft.windowTo) { picking = false }
        }
    }
    picking?.let { from ->
        TimeDialog(
            if (from) draft.windowFrom else draft.windowTo,
            onPick = { minute -> onChange(if (from) draft.copy(windowFrom = minute) else draft.copy(windowTo = minute)); picking = null },
            onDismiss = { picking = null },
        )
    }
}

private fun everyLabel(context: android.content.Context, minutes: Int): String {
    if (minutes < 60) return context.duration(minutes)
    val hours = minutes / 60.0
    val text = if (hours % 1.0 == 0.0) "${hours.toInt()}" else NumberFormat.getInstance().apply { maximumFractionDigits = 1 }.format(hours)
    return context.getString(R.string.hours_short, text)
}

@Composable
private fun TimeRow(label: String, minute: Int, onClick: () -> Unit) {
    Row(Modifier.fillMaxWidth(), verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
        Text(label, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
        TextButton(onClick = onClick) { Text(formatMinutes(minute), style = MonoDigits.copy(fontSize = MaterialTheme.typography.titleMedium.fontSize)) }
    }
}

/** A whole number on the number pad; an empty field reads as zero. */
@Composable
private fun NumberRow(label: String, value: Int, onChange: (Int) -> Unit) {
    Row(Modifier.fillMaxWidth(), verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
        Text(label, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
        OutlinedTextField(
            value = if (value > 0) value.toString() else "",
            onValueChange = { text -> onChange(text.filter(Char::isDigit).take(9).toIntOrNull() ?: 0) },
            placeholder = { Text("0", textAlign = TextAlign.End, modifier = Modifier.fillMaxWidth()) },
            singleLine = true,
            textStyle = MonoDigits.copy(textAlign = TextAlign.End, fontSize = MaterialTheme.typography.bodyLarge.fontSize),
            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
            modifier = Modifier.widthIn(min = 96.dp, max = 140.dp),
        )
    }
}
