package com.josh.syncday.ui.event

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TimePicker
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.material3.rememberTimePickerState
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.core.time.Minutes
import com.josh.syncday.core.time.Weekday
import com.josh.syncday.core.time.WeekdayMask
import com.josh.syncday.core.time.normalizeMinute
import com.josh.syncday.ui.theme.Syncday
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneOffset
import java.time.format.TextStyle
import java.util.Locale

/** Android's own clock-face time picker, always 24-hour as every time in the app. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TimeDialog(minute: Minutes, onPick: (Minutes) -> Unit, onDismiss: () -> Unit) {
    val normal = normalizeMinute(minute)
    val state = rememberTimePickerState(normal / 60, normal % 60, is24Hour = true)
    AlertDialog(
        onDismissRequest = onDismiss,
        confirmButton = { TextButton(onClick = { onPick(state.hour * 60 + state.minute); onDismiss() }) { Text(stringResource(R.string.ok)) } },
        dismissButton = { TextButton(onClick = onDismiss) { Text(stringResource(R.string.cancel)) } },
        text = { Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.Center) { TimePicker(state) } },
    )
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DateDialog(date: LocalDate, onPick: (LocalDate) -> Unit, onDismiss: () -> Unit) {
    val state = rememberDatePickerState(initialSelectedDateMillis = date.atStartOfDay().toInstant(ZoneOffset.UTC).toEpochMilli())
    DatePickerDialog(
        onDismissRequest = onDismiss,
        confirmButton = {
            TextButton(onClick = {
                state.selectedDateMillis?.let { onPick(Instant.ofEpochMilli(it).atZone(ZoneOffset.UTC).toLocalDate()) }
                onDismiss()
            }) { Text(stringResource(R.string.ok)) }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text(stringResource(R.string.cancel)) } },
    ) { DatePicker(state) }
}

/** Seven round toggles from the account's first day of the week; at least one day always stays on. */
@Composable
fun WeekdayToggles(mask: WeekdayMask, weekStart: Int = 1, onChange: (WeekdayMask) -> Unit) {
    val order = (0 until 7).map { Weekday.entries[(weekStart + it) % 7] }
    val accent = Syncday.colors.accent
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
        order.forEach { day ->
            val on = day in mask
            Surface(
                onClick = {
                    val next = mask.with(day, !on)
                    if (next.raw != 0) onChange(next)
                },
                shape = CircleShape,
                color = if (on) accent.base else MaterialTheme.colorScheme.surfaceContainerHighest,
                modifier = Modifier.size(40.dp),
            ) {
                Box(contentAlignment = Alignment.Center) {
                    Text(
                        java.time.DayOfWeek.of(if (day == Weekday.SUNDAY) 7 else day.index).getDisplayName(TextStyle.NARROW_STANDALONE, Locale.getDefault()),
                        color = if (on) accent.onBase else Syncday.colors.neutrals.textSecondary,
                        fontWeight = FontWeight.SemiBold,
                        modifier = Modifier.padding(2.dp),
                    )
                }
            }
        }
    }
}
