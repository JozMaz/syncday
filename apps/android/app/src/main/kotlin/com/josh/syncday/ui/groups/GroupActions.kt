package com.josh.syncday.ui.groups

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.EventAvailable
import androidx.compose.material.icons.rounded.Groups
import androidx.compose.material.icons.rounded.PersonAddAlt1
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.core.groups.isEmail
import com.josh.syncday.data.query.GroupState
import com.josh.syncday.ui.components.CircleTile
import com.josh.syncday.ui.theme.Syncday

/** The three things people come to a group for, as round buttons like a contact card's. */
@Composable
fun GroupActions(state: GroupState, onInvite: (String) -> Unit, onPlan: () -> Unit, onTeam: () -> Unit) {
    val ramp = Syncday.colors.ramp(state.colour)
    var asking by remember { mutableStateOf(false) }
    Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        if (state.isOwner) CircleTile(Icons.Rounded.PersonAddAlt1, stringResource(R.string.invite), ramp, Modifier.weight(1f)) { asking = true }
        if (state.canWrite) CircleTile(Icons.Rounded.EventAvailable, stringResource(R.string.add_event), ramp, Modifier.weight(1f), onClick = onPlan)
        CircleTile(Icons.Rounded.Groups, stringResource(R.string.who_is_free), ramp, Modifier.weight(1f), locked = !state.isPro, onClick = onTeam)
    }
    if (asking) InviteDialog({ asking = false }) { asking = false; onInvite(it) }
}

@Composable
private fun InviteDialog(onDismiss: () -> Unit, onSend: (String) -> Unit) {
    var email by remember { mutableStateOf("") }
    val address = email.trim()
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(stringResource(R.string.invite)) },
        text = {
            androidx.compose.foundation.layout.Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Text(stringResource(R.string.invite_hint))
                OutlinedTextField(
                    email, { email = it }, singleLine = true, placeholder = { Text("name@example.com") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email, imeAction = ImeAction.Send),
                    keyboardActions = KeyboardActions(onSend = { if (isEmail(address)) onSend(address) }),
                    modifier = Modifier.fillMaxWidth(),
                )
            }
        },
        confirmButton = { TextButton(onClick = { onSend(address) }, enabled = isEmail(address)) { Text(stringResource(R.string.invite)) } },
        dismissButton = { TextButton(onClick = onDismiss) { Text(stringResource(R.string.cancel)) } },
    )
}
