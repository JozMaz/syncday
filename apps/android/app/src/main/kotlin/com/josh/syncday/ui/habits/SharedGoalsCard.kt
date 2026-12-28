package com.josh.syncday.ui.habits

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.josh.syncday.R
import com.josh.syncday.core.habits.Habit
import com.josh.syncday.core.habits.MemberProgress
import com.josh.syncday.core.habits.SharedGoal
import com.josh.syncday.data.query.Directory
import com.josh.syncday.ui.components.MemberAvatar
import com.josh.syncday.ui.components.Ring
import com.josh.syncday.ui.components.SectionLabel
import com.josh.syncday.ui.components.SyncdayCard
import com.josh.syncday.ui.components.overflows
import com.josh.syncday.ui.habitAmount
import com.josh.syncday.ui.theme.MonoDigits
import com.josh.syncday.ui.theme.Syncday
import com.josh.syncday.ui.theme.symbolIcon

/** For whoever set a family or team goal: how each person is getting on today. */
@Composable
fun SharedGoalsCard(goals: List<SharedGoal>, directory: Directory) {
    SyncdayCard(Modifier.fillMaxWidth().padding(horizontal = 16.dp)) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            SectionLabel(stringResource(R.string.shared_goals), Modifier.padding(start = 0.dp))
            goals.forEach { SharedGoalRow(it, directory) }
        }
    }
}

/** A shared goal's name and target over a ring for everyone it is for. */
@Composable
private fun SharedGoalRow(goal: SharedGoal, directory: Directory) {
    val habit = goal.habit
    val context = LocalContext.current
    val row = rememberLazyListState()
    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            Icon(symbolIcon(habit.symbol), null, tint = Syncday.colors.ramp(habit.color).text, modifier = Modifier.size(16.dp))
            Text(habit.name, style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
            Text(context.habitAmount(habit.target, habit.unit), style = MaterialTheme.typography.labelMedium, color = Syncday.colors.neutrals.textSecondary)
        }
        LazyRow(state = row, userScrollEnabled = row.overflows, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            items(goal.people, key = { it.userId }) { MemberRing(habit, it, directory) }
        }
    }
}

/** One person's day on a shared goal: their face inside a ring of their progress. */
@Composable
private fun MemberRing(habit: Habit, person: MemberProgress, directory: Directory) {
    val ramp = Syncday.colors.ramp(habit.color)
    val context = LocalContext.current
    // A full name would not fit under a ring; the face above already says who.
    val name = directory.firstName(person.userId)?.takeIf { it.isNotEmpty() } ?: directory.name(person.userId) ?: ""
    Column(Modifier.width(64.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Ring(person.progress.toFloat(), ramp.base, ramp.soft, Modifier.size(52.dp), thickness = 4.dp) {
            MemberAvatar(directory, person.userId, 38.dp)
        }
        Text(name, fontSize = 11.sp, fontWeight = FontWeight.Medium, maxLines = 1, overflow = TextOverflow.Ellipsis)
        Text(context.habitAmount(person.total, habit.unit), style = MonoDigits.copy(fontSize = 10.sp, fontWeight = FontWeight.Medium), color = Syncday.colors.neutrals.textSecondary, maxLines = 1)
    }
}
