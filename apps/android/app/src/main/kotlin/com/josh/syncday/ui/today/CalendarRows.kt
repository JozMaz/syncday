package com.josh.syncday.ui.today

import android.content.Context
import android.content.Intent
import android.provider.CalendarContract
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.Cake
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.core.time.MINUTES_PER_DAY
import com.josh.syncday.core.timeline.CalendarAllDay
import com.josh.syncday.core.timeline.CalendarBlock
import com.josh.syncday.ui.duration
import com.josh.syncday.ui.theme.Syncday
import java.time.Instant

/** Opens the phone's calendar app at a moment, where the event itself belongs. */
fun openCalendarAt(context: Context, at: Instant) {
    val uri = CalendarContract.CONTENT_URI.buildUpon().appendPath("time").appendPath(at.toEpochMilli().toString()).build()
    runCatching { context.startActivity(Intent(Intent.ACTION_VIEW, uri).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)) }
}

/** An event from the phone's calendar: quieter than a plan, in its calendar's colour, opened where it belongs. */
@OptIn(ExperimentalFoundationApi::class)
@Composable
fun CalendarEventRow(block: CalendarBlock, startedBefore: Boolean, onPlanAfter: () -> Unit) {
    val context = LocalContext.current
    val haptics = LocalHapticFeedback.current
    val tint = Color(block.color)
    val shape = RoundedCornerShape(18.dp)
    val minutes = block.endMinute - block.startMinute
    var menu by remember { mutableStateOf(false) }
    Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min).heightIn(min = cardHeight(minutes, 0, false).dp)) {
        TimeRail(block.startMinute, block.endMinute, startedBefore, block.endMinute == MINUTES_PER_DAY, tint)
        Spacer(Modifier.width(8.dp))
        Box(Modifier.weight(1f).fillMaxHeight()) {
            Row(
                Modifier.fillMaxWidth().fillMaxHeight().clip(shape).background(MaterialTheme.colorScheme.surfaceContainerLowest).background(tint.copy(alpha = 0.1f))
                    .border(1.dp, tint.copy(alpha = 0.3f), shape)
                    .combinedClickable(onClick = { openCalendarAt(context, block.startsAt) }, onLongClick = { haptics.performHapticFeedback(HapticFeedbackType.LongPress); menu = true }),
            ) {
                Box(Modifier.width(4.dp).fillMaxHeight().background(tint.copy(alpha = 0.7f)))
                Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                    Text(block.title, style = MaterialTheme.typography.titleSmall, maxLines = 2, overflow = TextOverflow.Ellipsis)
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                        Icon(Icons.Rounded.CalendarMonth, null, tint = tint, modifier = Modifier.size(12.dp))
                        Text("${block.calendarName} · ${duration(minutes)}", style = MaterialTheme.typography.labelSmall, color = Syncday.colors.neutrals.textSecondary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                    }
                }
            }
            DropdownMenu(menu, { menu = false }) {
                DropdownMenuItem({ Text(stringResource(R.string.open_in_calendar)) }, { menu = false; openCalendarAt(context, block.startsAt) }, leadingIcon = { Icon(Icons.Rounded.CalendarMonth, null) })
                if (block.endMinute < MINUTES_PER_DAY) DropdownMenuItem({ Text(stringResource(R.string.plan_after)) }, { menu = false; onPlanAfter() }, leadingIcon = { Icon(Icons.Rounded.Add, null) })
            }
        }
    }
}

/** The day's all-day calendar events, such as birthdays and holidays, as chips above the hours. */
@Composable
fun AllDayStrip(events: List<CalendarAllDay>) {
    if (events.isEmpty()) return
    val context = LocalContext.current
    Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        events.forEach { event ->
            val tint = Color(event.color)
            Surface(
                onClick = { openCalendarAt(context, event.startsAt) }, shape = CircleShape, color = tint.copy(alpha = 0.12f),
                modifier = Modifier.widthIn(max = 260.dp).border(1.dp, tint.copy(alpha = 0.3f), CircleShape),
            ) {
                Row(Modifier.padding(horizontal = 12.dp, vertical = 8.dp), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    if (event.isBirthday) Icon(Icons.Rounded.Cake, null, tint = tint, modifier = Modifier.size(14.dp))
                    else Box(Modifier.size(8.dp).background(tint, CircleShape))
                    Text(event.title, style = MaterialTheme.typography.bodyMedium, maxLines = 1, overflow = TextOverflow.Ellipsis)
                }
            }
        }
    }
}
