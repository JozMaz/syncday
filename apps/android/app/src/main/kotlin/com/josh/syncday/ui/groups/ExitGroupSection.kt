package com.josh.syncday.ui.groups

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import kotlinx.coroutines.launch

/** The owner deletes the group; everyone else can leave it. */
@Composable
fun ExitGroupSection(name: String, isOwner: Boolean, busy: Boolean, exit: suspend () -> String?, onDone: () -> Unit) {
    val scope = rememberCoroutineScope()
    val haptics = LocalHapticFeedback.current
    var confirming by remember { mutableStateOf(false) }
    var failure by remember { mutableStateOf<String?>(null) }
    OutlinedButton(
        onClick = { haptics.performHapticFeedback(HapticFeedbackType.Reject); confirming = true }, enabled = !busy,
        modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp),
        colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error),
    ) { Text(stringResource(if (isOwner) R.string.delete_group else R.string.leave_group)) }

    if (confirming) AlertDialog(
        onDismissRequest = { confirming = false },
        title = { Text(stringResource(if (isOwner) R.string.delete_named else R.string.leave_named, name)) },
        text = { Text(stringResource(if (isOwner) R.string.delete_group_body else R.string.leave_body)) },
        confirmButton = {
            TextButton(onClick = {
                confirming = false
                scope.launch { exit()?.let { failure = it } ?: onDone() }
            }) { Text(stringResource(if (isOwner) R.string.delete else R.string.leave_group), color = MaterialTheme.colorScheme.error) }
        },
        dismissButton = { TextButton(onClick = { confirming = false }) { Text(stringResource(R.string.cancel)) } },
    )
    failure?.let { message ->
        AlertDialog(
            onDismissRequest = { failure = null },
            title = { Text(stringResource(R.string.went_wrong)) },
            text = { Text(message) },
            confirmButton = { TextButton(onClick = { failure = null }) { Text(stringResource(R.string.ok)) } },
        )
    }
}
