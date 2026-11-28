package com.josh.syncday.ui.planning

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Redo
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.core.timeline.Gap
import com.josh.syncday.core.timeline.Moment
import com.josh.syncday.ui.components.SyncdayCard
import com.josh.syncday.ui.theme.Syncday
import java.time.LocalDate

/** Yesterday's unfinished events, offered a place in today's free time. */
@Composable
fun RolloverBanner(count: Int, busy: Boolean, onMove: () -> Unit, onDismiss: () -> Unit) {
    val accent = Syncday.colors.accent
    SyncdayCard(Modifier.fillMaxWidth().padding(horizontal = 16.dp)) {
        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Icon(Icons.Rounded.Redo, null, tint = accent.base)
                Text(pluralStringResource(R.plurals.unfinished_yesterday, count, count), style = MaterialTheme.typography.titleSmall)
            }
            Text(stringResource(R.string.rollover_body), style = MaterialTheme.typography.bodySmall, color = Syncday.colors.neutrals.textSecondary)
            Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(onClick = onMove, enabled = !busy) { Text(stringResource(R.string.move_to_today)) }
                TextButton(onClick = onDismiss) { Text(stringResource(R.string.not_now), color = Syncday.colors.neutrals.textSecondary) }
            }
        }
    }
}

/** Shorter than this a gap is not worth planning. */
private const val MINIMUM_MINUTES = 15

/**
 * Only a gap still ahead can be filled; today's is trimmed to start from now,
 * on the next five minutes. Null when what is left is too short.
 */
fun fillableGap(gap: Gap, date: LocalDate, moment: Moment): Gap? {
    if (date < moment.date) return null
    val nextFive = (moment.minute + 4) / 5 * 5
    val start = if (date == moment.date) maxOf(gap.startMinute, nextFive) else gap.startMinute
    return if (gap.endMinute - start >= MINIMUM_MINUTES) Gap(start, gap.endMinute) else null
}
