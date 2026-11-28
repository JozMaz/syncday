package com.josh.syncday.ui.groups

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.WbSunny
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.core.domain.Occurrence
import com.josh.syncday.core.time.formatRange
import com.josh.syncday.data.query.Directory
import com.josh.syncday.data.query.Schedule
import com.josh.syncday.ui.components.MemberAvatar
import com.josh.syncday.ui.components.Section
import com.josh.syncday.ui.theme.MonoDigits
import com.josh.syncday.ui.theme.Syncday
import com.josh.syncday.ui.theme.symbolIcon

/** What the group has on today, each plan a tap away from its detail. */
@Composable
fun GroupToday(plans: List<Occurrence>, data: Schedule, directory: Directory, onOpen: (Occurrence) -> Unit) {
    val neutrals = Syncday.colors.neutrals
    Section(stringResource(R.string.today_in_group)) {
        if (plans.isEmpty()) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Icon(Icons.Rounded.WbSunny, null, tint = neutrals.textTertiary, modifier = Modifier.size(18.dp))
                Text(stringResource(R.string.nothing_planned_today), color = neutrals.textSecondary)
            }
        }
        plans.forEach { plan ->
            val activity = data.activity(plan.activityId)
            val ramp = Syncday.colors.ramp(activity?.color ?: ColorKey.graphite)
            Row(Modifier.fillMaxWidth().clickable { onOpen(plan) }, verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Box(Modifier.size(34.dp).background(ramp.soft, RoundedCornerShape(10.dp)), contentAlignment = Alignment.Center) {
                    Icon(symbolIcon(activity?.symbol), null, tint = ramp.text, modifier = Modifier.size(18.dp))
                }
                Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                    Text(plan.title ?: activity?.name ?: stringResource(R.string.untitled), style = MaterialTheme.typography.titleSmall, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    Text(formatRange(plan.startMinute, plan.startMinute + plan.durationMin), style = MonoDigits.copy(fontSize = MaterialTheme.typography.bodySmall.fontSize), color = neutrals.textSecondary)
                }
                plan.assigneeId?.let { MemberAvatar(directory, it, 26.dp) }
            }
        }
    }
}
