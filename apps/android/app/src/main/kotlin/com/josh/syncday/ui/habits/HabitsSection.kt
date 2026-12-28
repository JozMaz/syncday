package com.josh.syncday.ui.habits

import androidx.compose.animation.animateContentSize
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.WaterDrop
import androidx.compose.material.icons.rounded.WorkspacePremium
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Icon
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.core.domain.Plan
import com.josh.syncday.core.habits.canEditHabit
import com.josh.syncday.core.habits.habitDays
import com.josh.syncday.core.habits.sharedGoals
import com.josh.syncday.core.plan.canAddPersonalHabit
import com.josh.syncday.core.time.minuteOfDay
import com.josh.syncday.data.query.Directory
import com.josh.syncday.ui.components.Ring
import com.josh.syncday.ui.components.overflows
import com.josh.syncday.ui.main.Nav
import com.josh.syncday.ui.theme.Syncday
import kotlinx.coroutines.launch
import java.time.LocalDate

/** A few personal goals come free; a Pro group lets its editors set shared ones even on a free account. */
fun canAddHabits(plan: Plan, directory: Directory, personalCount: Int): Boolean =
    canAddPersonalHabit(plan, personalCount) || directory.writable.any { it.isPro }

/**
 * Today's goals under the now card and, for whoever set a group's goals,
 * everyone else's progress on them. After a plan lapses the habits stay and
 * still log; only adding more than the free few is locked.
 */
@Composable
fun HabitsSection(container: AppContainer, nav: Nav, today: LocalDate) {
    val scope = rememberCoroutineScope()
    val habits by container.queries.habits.collectAsState()
    val logs by container.queries.habitLogs.collectAsState()
    val directory by container.directory.collectAsState()
    val account by container.session.account.collectAsState()
    var locked by remember { mutableStateOf(false) }
    val plan = account?.plan ?: Plan.free
    val days = remember(habits, logs, directory.viewerId, today) { habitDays(habits, logs, directory.viewerId, today).filter { it.due } }
    val goals = remember(habits, logs, directory, today) {
        sharedGoals(habits, logs, directory.groups.flatMap { it.members }, directory.viewerId, directory.access, today)
    }
    val personalCount = habits.count { it.groupId == null && !it.isArchived }
    val allowed = canAddHabits(plan, directory, personalCount)
    val add = { if (allowed) nav.habit(null) else locked = true }

    val row = rememberLazyListState()
    Column(Modifier.animateContentSize(), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        LazyRow(state = row, userScrollEnabled = row.overflows, contentPadding = PaddingValues(horizontal = 12.dp), horizontalArrangement = Arrangement.spacedBy(4.dp)) {
            items(days, key = { it.habit.id }) { day ->
                Box(Modifier.animateItem()) {
                    HabitTile(
                        day, directory,
                        canEdit = canEditHabit(day.habit, directory.viewerId, day.habit.groupId?.let { directory.access(it) }),
                        onLog = { scope.launch { container.habits.log(day.habit, today, minuteOfDay(), day.habit.step) } },
                        onUndo = { scope.launch { container.habits.undoLast(day.habit.id, today, directory.viewerId) } },
                        onEdit = { nav.habit(day.habit.id) },
                    )
                }
            }
            if (!allowed && days.isEmpty()) item("teaser") { WaterTeaser { locked = true } }
            item("add") { AddHabitTile(locked = !allowed, onClick = add) }
        }
        if (goals.isNotEmpty()) SharedGoalsCard(goals, directory)
    }
    if (locked) ProDialog(stringResource(R.string.habit_limit)) { locked = false }
}

@Composable
private fun AddHabitTile(locked: Boolean, onClick: () -> Unit) {
    val neutrals = Syncday.colors.neutrals
    TileFrame(onClick = onClick) {
        Surface(Modifier.size(TileLayout.ring), shape = CircleShape, color = androidx.compose.ui.graphics.Color.Transparent, border = BorderStroke(1.5.dp, neutrals.separator)) {
            Box(contentAlignment = Alignment.Center) {
                Icon(
                    if (locked) Icons.Rounded.Lock else Icons.Rounded.Add,
                    stringResource(if (locked) R.string.add_habit_pro else R.string.add_habit),
                    tint = neutrals.textTertiary,
                )
            }
        }
        TileLabel(stringResource(R.string.add), muted = true)
    }
}

/** What a free account sees: the water goal, shown but locked. */
@Composable
private fun WaterTeaser(onClick: () -> Unit) {
    val ramp = Syncday.colors.ramp(ColorKey.sky)
    val accent = Syncday.colors.accent
    TileFrame(onClick = onClick) {
        Box {
            Ring(0.35f, ramp.base, ramp.soft, Modifier.size(TileLayout.ring)) {
                Icon(Icons.Rounded.WaterDrop, null, tint = ramp.text, modifier = Modifier.size(24.dp))
            }
            CornerMark {
                Surface(Modifier.size(18.dp), shape = CircleShape, color = accent.soft) {
                    Box(contentAlignment = Alignment.Center) { Icon(Icons.Rounded.WorkspacePremium, null, tint = accent.text, modifier = Modifier.size(11.dp)) }
                }
            }
        }
        TileLabel(stringResource(R.string.habit_water))
    }
}

/** Explains a Pro feature while buying it is not yet in the Android app. */
@Composable
fun ProDialog(message: String, onDismiss: () -> Unit) {
    AlertDialog(
        onDismissRequest = onDismiss,
        icon = { Icon(Icons.Rounded.WorkspacePremium, null) },
        title = { Text(stringResource(R.string.pro_plan)) },
        text = { Text(message + "\n\n" + stringResource(R.string.pro_on_android)) },
        confirmButton = { TextButton(onClick = onDismiss) { Text(stringResource(R.string.ok)) } },
    )
}
