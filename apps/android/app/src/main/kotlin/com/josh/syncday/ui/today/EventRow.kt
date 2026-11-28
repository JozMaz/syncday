package com.josh.syncday.ui.today

import androidx.compose.animation.animateColorAsState
import androidx.compose.foundation.ExperimentalFoundationApi
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.combinedClickable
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
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Flag
import androidx.compose.material.icons.rounded.Redo
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.core.domain.Activity
import com.josh.syncday.core.domain.ChecklistItem
import com.josh.syncday.core.domain.DaySegment
import com.josh.syncday.core.domain.MarkOutcome
import com.josh.syncday.core.domain.Priority
import com.josh.syncday.core.domain.checklistPreview
import com.josh.syncday.core.time.formatMinutes
import com.josh.syncday.ui.duration
import com.josh.syncday.ui.theme.MonoDigits
import com.josh.syncday.ui.theme.Ramp
import com.josh.syncday.ui.theme.Syncday
import com.josh.syncday.ui.theme.symbolIcon

const val RAIL_WIDTH = 54

/** How a card reads at a glance: a finished one steps back, an important one forward, the current one glows. */
private data class CardStyle(val background: Color, val border: Color, val borderWidth: Float, val glow: Color?, val opacity: Float, val struck: Boolean, val skipped: Boolean, val high: Boolean)

private fun cardStyle(ramp: Ramp, priority: Priority, mark: MarkOutcome?, isNow: Boolean): CardStyle {
    if (mark != null) return CardStyle(ramp.soft, ramp.border, 1f, null, if (mark == MarkOutcome.done) 0.55f else 0.45f, true, mark == MarkOutcome.skipped, false)
    val high = priority == Priority.high
    return CardStyle(
        background = if (high) ramp.base.copy(alpha = 0.2f) else ramp.soft,
        border = if (high || isNow) ramp.base else ramp.border,
        borderWidth = if (high) 1.5f else 1f,
        glow = if (high || isNow) ramp.base else null,
        opacity = 1f, struck = false, skipped = false, high = high,
    )
}

/** Softly proportional: a 15-minute block stays readable, an 8-hour sleep does not take over the screen. */
fun cardHeight(minutes: Int, checklistLines: Int, shared: Boolean): Int {
    val extra = if (shared) 18 else 0
    val base = (56 + (minutes - 30) * 0.35).coerceIn(56.0, 200.0).toInt() + extra
    return if (checklistLines > 0) maxOf(base, 52 + checklistLines * 20 + extra) else base
}

/** What a card says about the people and group around an event. */
data class CardPeople(
    val groupName: String?,
    val groupColor: com.josh.syncday.core.domain.ColorKey?,
    val authorName: String?,
    val assignee: String?,
    val going: Int,
)

@OptIn(ExperimentalFoundationApi::class)
@Composable
fun EventRow(
    segment: DaySegment,
    activity: Activity?,
    checklist: List<ChecklistItem>,
    conflictText: String?,
    people: CardPeople,
    mark: MarkOutcome?,
    nowProgress: Float?,
    onOpen: () -> Unit,
    onLongPress: () -> Unit,
    onToggleDone: (() -> Unit)?,
    menu: @Composable () -> Unit,
) {
    val colors = Syncday.colors
    val ramp = colors.ramp(activity?.color ?: com.josh.syncday.core.domain.ColorKey.graphite)
    val style = cardStyle(ramp, segment.priority, mark, nowProgress != null)
    val minutes = segment.endMinute - segment.startMinute
    val preview = checklistPreview(checklist, minutes)
    val shape = RoundedCornerShape(18.dp)
    val haptics = LocalHapticFeedback.current
    Row(Modifier.fillMaxWidth().height(IntrinsicSize.Min).heightIn(min = cardHeight(minutes, preview.shown.size, segment.groupId != null).dp)) {
        TimeRail(segment, ramp.base)
        Spacer(Modifier.width(8.dp))
        Box(Modifier.weight(1f).fillMaxHeight()) {
            Row(
                Modifier
                    .fillMaxSize()
                    .alpha(style.opacity)
                    .then(if (style.glow != null) Modifier.shadow(10.dp, shape, ambientColor = style.glow, spotColor = style.glow) else Modifier)
                    .clip(shape)
                    .background(style.background)
                    .then(if (nowProgress != null && mark == null) Modifier.nowFill(nowProgress, ramp.base.copy(alpha = 0.14f)) else Modifier)
                    .border(style.borderWidth.dp, style.border, shape)
                    .combinedClickable(onClick = onOpen, onLongClick = {
                        haptics.performHapticFeedback(HapticFeedbackType.LongPress)
                        onLongPress()
                    }),
            ) {
                Box(Modifier.width(4.dp).fillMaxHeight().background(ramp.base))
                Box(Modifier.weight(1f).fillMaxHeight()) {
                    Column(Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                        TitleRow(segment, activity, ramp, style)
                        preview.shown.forEach { ChecklistLine(it, segment.occurrenceDate, ramp) }
                        if (preview.hidden > 0) Text("+${preview.hidden}", style = MaterialTheme.typography.labelSmall, color = colors.neutrals.textTertiary)
                        SharedLine(people)
                        people.assignee?.let { Text(it, style = MaterialTheme.typography.labelSmall, color = ramp.text) }
                        if (segment.groupId != null && people.going > 0) {
                            Text(pluralStringResource(R.plurals.going_count, people.going, people.going), style = MaterialTheme.typography.labelSmall, color = colors.neutrals.textSecondary)
                        }
                        Meta(minutes, segment.isOverridden, conflictText)
                    }
                }
                if (onToggleDone != null) {
                    DoneCheck(mark == MarkOutcome.done, ramp, Modifier.align(Alignment.CenterVertically).padding(end = 10.dp)) {
                        haptics.performHapticFeedback(HapticFeedbackType.Confirm)
                        onToggleDone()
                    }
                }
            }
            menu()
        }
    }
}

@Composable
private fun TimeRail(segment: DaySegment, tint: Color) =
    TimeRail(segment.startMinute, segment.endMinute, segment.continuesFromPrevDay, segment.continuesToNextDay, tint)

/** The start and end times beside a card, with a line in its colour between them; faded where it runs over a day's edge. */
@Composable
fun TimeRail(start: Int, end: Int, startFaded: Boolean, endFaded: Boolean, tint: Color) {
    val n = Syncday.colors.neutrals
    Box(Modifier.width(RAIL_WIDTH.dp).fillMaxHeight()) {
        Box(Modifier.align(Alignment.CenterEnd).padding(end = 7.dp, top = 22.dp, bottom = 22.dp).width(2.dp).fillMaxHeight().clip(CircleShape).background(tint.copy(alpha = 0.35f)))
        Text(formatMinutes(start), style = MaterialTheme.typography.labelMedium.merge(MonoDigits), color = if (startFaded) n.textTertiary else n.textSecondary, modifier = Modifier.align(Alignment.TopStart).padding(top = 2.dp))
        Text(formatMinutes(end), style = MaterialTheme.typography.labelMedium.merge(MonoDigits), color = if (endFaded) n.textTertiary else n.textSecondary, modifier = Modifier.align(Alignment.BottomStart).padding(bottom = 2.dp))
    }
}

@Composable
private fun TitleRow(segment: DaySegment, activity: Activity?, ramp: Ramp, style: CardStyle) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        Icon(symbolIcon(activity?.symbol), null, tint = ramp.text, modifier = Modifier.size(16.dp))
        Text(
            segment.title ?: activity?.name ?: stringResource(R.string.untitled),
            style = MaterialTheme.typography.titleSmall,
            color = Syncday.colors.neutrals.text,
            textDecoration = if (style.struck) TextDecoration.LineThrough else null,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.weight(1f, fill = false),
        )
        if (style.high) Icon(Icons.Rounded.Flag, null, tint = ramp.base, modifier = Modifier.size(14.dp))
        if (style.skipped) Icon(Icons.Rounded.Redo, null, tint = ramp.text, modifier = Modifier.size(14.dp))
    }
}

@Composable
private fun ChecklistLine(item: ChecklistItem, date: java.time.LocalDate, ramp: Ramp) {
    val done = item.isDone(date)
    Row(verticalAlignment = Alignment.CenterVertically, modifier = Modifier.padding(start = (item.level * 12).dp)) {
        Box(
            Modifier.size(12.dp).clip(CircleShape).then(if (done) Modifier.background(ramp.base) else Modifier.border(1.5.dp, ramp.border, CircleShape)),
            contentAlignment = Alignment.Center,
        ) { if (done) Icon(Icons.Rounded.Check, null, tint = ramp.onBase, modifier = Modifier.size(9.dp)) }
        Text(
            item.text, style = MaterialTheme.typography.bodySmall, color = Syncday.colors.neutrals.textSecondary, maxLines = 1,
            overflow = TextOverflow.Ellipsis, modifier = Modifier.padding(start = 6.dp),
            textDecoration = if (done) TextDecoration.LineThrough else null,
        )
    }
}

@Composable
private fun SharedLine(people: CardPeople) {
    val parts = listOfNotNull(people.authorName, people.groupName)
    if (parts.isEmpty()) return
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(5.dp)) {
        people.groupColor?.let { com.josh.syncday.ui.components.GroupDot(it, 7.dp) }
        Text(parts.joinToString(" · "), style = MaterialTheme.typography.labelSmall, color = Syncday.colors.neutrals.textSecondary, maxLines = 1, overflow = TextOverflow.Ellipsis)
    }
}

@Composable
private fun Meta(minutes: Int, edited: Boolean, conflictText: String?) {
    val n = Syncday.colors.neutrals
    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(duration(minutes), style = MaterialTheme.typography.labelSmall, color = n.textSecondary)
        if (edited) Text("· " + stringResource(R.string.edited), style = MaterialTheme.typography.labelSmall, color = n.textTertiary)
    }
    if (conflictText != null) {
        Text(conflictText, style = MaterialTheme.typography.labelSmall, color = Syncday.colors.danger, maxLines = 1, overflow = TextOverflow.Ellipsis)
    }
}

@Composable
private fun DoneCheck(done: Boolean, ramp: Ramp, modifier: Modifier = Modifier, onToggle: () -> Unit) {
    val fill by animateColorAsState(if (done) ramp.base else Color.Transparent, label = "done")
    Box(
        modifier.size(26.dp).clip(CircleShape).background(fill).border(2.dp, ramp.base, CircleShape).clickable(onClick = onToggle),
        contentAlignment = Alignment.Center,
    ) {
        if (done) Icon(Icons.Rounded.Check, null, tint = ramp.onBase, modifier = Modifier.size(16.dp))
    }
}

private fun Modifier.fillMaxSize() = this.fillMaxWidth().fillMaxHeight()

/** How far through a running block we are, as a tint filling the card from the top. */
private fun Modifier.nowFill(progress: Float, tint: Color) = drawBehind {
    drawRect(tint, size = androidx.compose.ui.geometry.Size(size.width, size.height * progress.coerceIn(0f, 1f)))
}
