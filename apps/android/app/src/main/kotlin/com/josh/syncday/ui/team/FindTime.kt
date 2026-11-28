package com.josh.syncday.ui.team

import androidx.compose.animation.animateContentSize
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.core.groups.ScheduleGroup
import com.josh.syncday.core.team.SlotOptions
import com.josh.syncday.core.team.commonFreeSlots
import com.josh.syncday.core.team.nextQuarter
import com.josh.syncday.core.time.formatRange
import com.josh.syncday.core.time.minuteOfDay
import com.josh.syncday.core.timeline.Gap
import com.josh.syncday.data.api.MemberAvailability
import com.josh.syncday.data.query.Directory
import com.josh.syncday.ui.components.Section
import com.josh.syncday.ui.components.Segmented
import com.josh.syncday.ui.theme.MonoDigits
import com.josh.syncday.ui.theme.Syncday
import java.time.LocalDate

private val lengths = listOf(30, 60, 90)
private const val SHOWN_SLOTS = 6

/** Pick people and a length; the free stretches they share come up as tappable times. */
@Composable
fun FindTime(group: ScheduleGroup?, date: LocalDate, today: LocalDate, members: List<MemberAvailability>, directory: Directory, onPlan: (Gap, Int) -> Unit) {
    val context = LocalContext.current
    val haptics = LocalHapticFeedback.current
    var picked by remember(members) { mutableStateOf(members.map { it.userId }.toSet()) }
    var length by rememberSaveable { mutableStateOf(60) }
    val slots = remember(picked, length, members, date, group) {
        var options = SlotOptions(minMinutes = length)
        val from = group?.workFrom
        val to = group?.workTo
        if (from != null && to != null) options = options.copy(dayStart = from, dayEnd = to)
        if (date == today) options = options.copy(notBefore = nextQuarter(minuteOfDay()))
        commonFreeSlots(members.filter { it.userId in picked }.map { it.busy }, options).take(SHOWN_SLOTS)
    }
    val accent = Syncday.colors.accent

    Section(stringResource(R.string.find_a_time), footer = stringResource(R.string.find_time_footer)) {
        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text(stringResource(R.string.who), style = MaterialTheme.typography.labelMedium, color = Syncday.colors.neutrals.textSecondary)
            Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                members.forEach { member ->
                    val on = member.userId in picked
                    FilterChip(
                        selected = on,
                        onClick = { haptics.performHapticFeedback(HapticFeedbackType.SegmentTick); picked = if (on) picked - member.userId else picked + member.userId },
                        label = { Text(directory.name(member.userId) ?: "") },
                        colors = FilterChipDefaults.filterChipColors(selectedContainerColor = accent.base, selectedLabelColor = accent.onBase),
                    )
                }
            }
        }
        Segmented(stringResource(R.string.how_long), length, lengths, { context.getString(R.string.minutes_count, it) }) { length = it }
        Column(Modifier.animateContentSize(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            if (slots.isEmpty()) Text(stringResource(R.string.no_shared_time), color = Syncday.colors.neutrals.textSecondary)
            slots.forEach { slot ->
                Surface(
                    onClick = { haptics.performHapticFeedback(HapticFeedbackType.ContextClick); onPlan(slot, length) },
                    shape = RoundedCornerShape(12.dp), color = accent.soft, modifier = Modifier.fillMaxWidth(),
                ) {
                    Text(
                        formatRange(slot.startMinute, minOf(slot.endMinute, slot.startMinute + length)),
                        style = MonoDigits.copy(fontSize = MaterialTheme.typography.titleMedium.fontSize), color = accent.text,
                        modifier = Modifier.fillMaxWidth().padding(12.dp),
                    )
                }
            }
        }
    }
}
