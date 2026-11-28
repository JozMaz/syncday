package com.josh.syncday.ui.today

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.EventBusy
import androidx.compose.material.icons.rounded.RadioButtonUnchecked
import androidx.compose.material.icons.rounded.Redo
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.res.stringResource
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.domain.DaySegment
import com.josh.syncday.core.domain.Frequency
import com.josh.syncday.core.domain.MarkOutcome
import com.josh.syncday.data.query.Schedule
import com.josh.syncday.data.repo.EditScope
import kotlinx.coroutines.launch

/** A card's long-press menu: mark it, change it, copy it or take it away. */
@Composable
fun EventMenu(
    expanded: Boolean,
    onDismiss: () -> Unit,
    reached: Boolean,
    mark: MarkOutcome?,
    canEdit: Boolean,
    repeats: Boolean,
    onMark: (MarkOutcome?) -> Unit,
    onEdit: () -> Unit,
    onDuplicate: () -> Unit,
    onSkipDay: () -> Unit,
    onDelete: () -> Unit,
) {
    DropdownMenu(expanded, onDismiss) {
        if (reached) {
            if (mark == null) {
                DropdownMenuItem({ Text(stringResource(R.string.mark_done)) }, { onDismiss(); onMark(MarkOutcome.done) }, leadingIcon = { Icon(Icons.Rounded.CheckCircle, null) })
                DropdownMenuItem({ Text(stringResource(R.string.didnt_happen)) }, { onDismiss(); onMark(MarkOutcome.skipped) }, leadingIcon = { Icon(Icons.Rounded.Redo, null) })
            } else {
                DropdownMenuItem({ Text(stringResource(R.string.not_done)) }, { onDismiss(); onMark(null) }, leadingIcon = { Icon(Icons.Rounded.RadioButtonUnchecked, null) })
            }
            HorizontalDivider()
        }
        if (canEdit) {
            DropdownMenuItem({ Text(stringResource(R.string.edit)) }, { onDismiss(); onEdit() }, leadingIcon = { Icon(Icons.Rounded.Edit, null) })
            DropdownMenuItem({ Text(stringResource(R.string.duplicate)) }, { onDismiss(); onDuplicate() }, leadingIcon = { Icon(Icons.Rounded.ContentCopy, null) })
            if (repeats) DropdownMenuItem({ Text(stringResource(R.string.skip_this_day)) }, { onDismiss(); onSkipDay() }, leadingIcon = { Icon(Icons.Rounded.EventBusy, null) })
            DropdownMenuItem(
                { Text(stringResource(R.string.delete), color = MaterialTheme.colorScheme.error) }, { onDismiss(); onDelete() },
                leadingIcon = { Icon(Icons.Rounded.Delete, null, tint = MaterialTheme.colorScheme.error) },
            )
        } else {
            DropdownMenuItem({ Text(stringResource(R.string.copy_to_mine)) }, { onDismiss(); onDuplicate() }, leadingIcon = { Icon(Icons.Rounded.ContentCopy, null) })
        }
    }
}

/** Deleting asks whether a repeating event goes for this day or for good. */
@Composable
fun DeleteEventDialog(container: AppContainer, segment: DaySegment, schedule: Schedule?, onDone: () -> Unit) {
    val scope = rememberCoroutineScope()
    val repeats = schedule?.rulesById?.get(segment.ruleId)?.freq?.let { it != Frequency.none } ?: false
    fun remove(editScope: EditScope) {
        scope.launch { container.events.remove(segment.ruleId, segment.occurrenceDate, editScope) }
        onDone()
    }
    AlertDialog(
        onDismissRequest = onDone,
        title = { Text(stringResource(R.string.delete_event_q)) },
        text = if (repeats) ({ Text(stringResource(R.string.this_event_repeats)) }) else null,
        confirmButton = {
            if (repeats) {
                TextButton(onClick = { remove(EditScope.Series) }) { Text(stringResource(R.string.all_events), color = MaterialTheme.colorScheme.error) }
            } else {
                TextButton(onClick = { remove(EditScope.Series) }) { Text(stringResource(R.string.delete), color = MaterialTheme.colorScheme.error) }
            }
        },
        dismissButton = {
            if (repeats) TextButton(onClick = { remove(EditScope.Occurrence) }) { Text(stringResource(R.string.this_day_only)) }
            else TextButton(onClick = onDone) { Text(stringResource(R.string.cancel)) }
        },
    )
}
