package com.josh.syncday.ui.habits

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.spring
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Undo
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.core.habits.HabitDay
import com.josh.syncday.core.habits.HabitKind
import com.josh.syncday.core.habits.HabitUnit
import com.josh.syncday.data.query.Directory
import com.josh.syncday.ui.components.MemberAvatar
import com.josh.syncday.ui.components.Ring
import com.josh.syncday.ui.habitAmount
import com.josh.syncday.ui.theme.Syncday
import com.josh.syncday.ui.theme.symbolIcon
import java.text.NumberFormat

/** One goal: a tap logs a step, a long press offers undo and editing. */
@Composable
fun HabitTile(
    day: HabitDay,
    directory: Directory,
    canEdit: Boolean,
    onLog: () -> Unit,
    onUndo: () -> Unit,
    onEdit: () -> Unit,
) {
    val habit = day.habit
    val ramp = Syncday.colors.ramp(habit.color)
    val haptics = LocalHapticFeedback.current
    var menu by remember { mutableStateOf(false) }
    var wasMet by remember { mutableStateOf(day.met) }
    LaunchedEffect(day.met) {
        if (day.met && !wasMet) haptics.performHapticFeedback(HapticFeedbackType.Confirm)
        wasMet = day.met
    }
    val author = habit.authorId?.takeIf { habit.groupId != null && it != directory.viewerId }

    Box {
        TileFrame(onClick = onLog, onLongClick = { menu = true }, feedback = if (day.met) HapticFeedbackType.SegmentTick else HapticFeedbackType.ContextClick) {
            Box {
                Ring(day.progress.toFloat(), ramp.base, ramp.soft, Modifier.size(TileLayout.ring)) {
                    AnimatedContent(day.met, transitionSpec = { scaleIn(spring(dampingRatio = 0.5f)) togetherWith scaleOut() }, label = "met") { met ->
                        Icon(
                            if (met) Icons.Rounded.Check else symbolIcon(habit.symbol), null,
                            tint = if (met) ramp.base else ramp.text, modifier = Modifier.size(24.dp),
                        )
                    }
                }
                if (author != null) CornerMark { MemberAvatar(directory, author, 20.dp) }
            }
            TileLabel(habit.name, amountText(day))
            StreakFlame(day.streak)
        }
        DropdownMenu(menu, onDismissRequest = { menu = false }) {
            Text(
                author?.let { "${habit.name} · " + stringResource(R.string.from_person, directory.name(it) ?: "") } ?: habit.name,
                style = MaterialTheme.typography.labelMedium, color = Syncday.colors.neutrals.textSecondary,
                maxLines = 1, modifier = Modifier.widthIn(max = 240.dp).padding(horizontal = 16.dp, vertical = 8.dp),
            )
            DropdownMenuItem(
                text = { Text(stringResource(R.string.undo_last)) }, enabled = day.total > 0,
                leadingIcon = { Icon(Icons.AutoMirrored.Rounded.Undo, null) },
                onClick = { menu = false; onUndo() },
            )
            if (canEdit) DropdownMenuItem(
                text = { Text(stringResource(R.string.edit_habit)) },
                leadingIcon = { Icon(Icons.Rounded.Edit, null) },
                onClick = { menu = false; onEdit() },
            )
        }
    }
}

@Composable
private fun amountText(day: HabitDay): String {
    val context = LocalContext.current
    val habit = day.habit
    if (habit.kind == HabitKind.check) return stringResource(if (day.met) R.string.done else R.string.not_yet)
    val number = NumberFormat.getIntegerInstance()
    return when (habit.unit) {
        // Millilitres turn into litres partway, so only they need the unit twice.
        HabitUnit.ml -> "${context.habitAmount(day.total, HabitUnit.ml)} / ${context.habitAmount(habit.target, HabitUnit.ml)}"
        // The figure alone says what is counted; the word would not fit beside two big numbers.
        HabitUnit.steps -> "${number.format(day.total)} / ${number.format(habit.target)}"
        else -> "${number.format(day.total)} / ${context.habitAmount(habit.target, habit.unit)}"
    }
}
