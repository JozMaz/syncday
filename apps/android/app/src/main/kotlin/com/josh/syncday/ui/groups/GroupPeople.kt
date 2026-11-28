package com.josh.syncday.ui.groups

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Send
import androidx.compose.material.icons.rounded.ChevronRight
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.MailOutline
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TextField
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.core.groups.GroupMember
import com.josh.syncday.core.groups.GroupRole
import com.josh.syncday.core.groups.isEmail
import com.josh.syncday.data.api.InviteRow
import com.josh.syncday.data.query.Directory
import com.josh.syncday.ui.components.MemberAvatar
import com.josh.syncday.ui.components.Section
import com.josh.syncday.ui.theme.Syncday

/** Everyone in the group and their role. The owner can tap anyone else to change what they may do. */
@Composable
fun MembersSection(members: List<GroupMember>, directory: Directory, canManage: Boolean, onRole: (String, GroupRole) -> Unit, onRemove: (String) -> Unit) {
    Section(stringResource(R.string.people)) {
        members.forEach { member -> MemberRow(member, directory, canManage && !directory.isViewer(member.userId) && member.role != GroupRole.owner, onRole, onRemove) }
    }
}

@Composable
private fun MemberRow(member: GroupMember, directory: Directory, manageable: Boolean, onRole: (String, GroupRole) -> Unit, onRemove: (String) -> Unit) {
    var menu by remember { mutableStateOf(false) }
    val neutrals = Syncday.colors.neutrals
    val name = directory.name(member.userId) ?: stringResource(R.string.someone)
    Box {
        Row(
            Modifier.fillMaxWidth().clickable(enabled = manageable) { menu = true }.padding(vertical = 2.dp),
            verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            MemberAvatar(directory, member.userId, 30.dp)
            Text(
                if (directory.isViewer(member.userId)) stringResource(R.string.you_suffix, name) else name,
                style = MaterialTheme.typography.bodyLarge, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f),
            )
            Text(
                stringResource(when (member.role) { GroupRole.owner -> R.string.owner; GroupRole.editor -> R.string.can_add; GroupRole.member -> R.string.can_view }),
                color = neutrals.textSecondary,
            )
            if (manageable) Icon(Icons.Rounded.ChevronRight, null, tint = neutrals.textTertiary, modifier = Modifier.size(18.dp))
        }
        DropdownMenu(menu, { menu = false }) {
            if (member.role == GroupRole.editor) DropdownMenuItem({ Text(stringResource(R.string.view_only_role)) }, { menu = false; onRole(member.userId, GroupRole.member) })
            else DropdownMenuItem({ Text(stringResource(R.string.let_them_add)) }, { menu = false; onRole(member.userId, GroupRole.editor) })
            DropdownMenuItem({ Text(stringResource(R.string.remove_from_group), color = MaterialTheme.colorScheme.error) }, { menu = false; onRemove(member.userId) })
        }
    }
}

/** The owner's invitations: who is still pending, and a line to invite one more until the seats run out. */
@Composable
fun InviteSection(invites: List<InviteRow>, used: Int, max: Int, busy: Boolean, onInvite: (String) -> Unit, onCancel: (InviteRow) -> Unit, onFull: () -> Unit) {
    var cancelling by remember { mutableStateOf<InviteRow?>(null) }
    val neutrals = Syncday.colors.neutrals
    val full = used >= max
    Section(stringResource(R.string.invite), footer = stringResource(R.string.seats_of, used, max) + " · " + stringResource(R.string.invite_footer)) {
        invites.forEach { invite ->
            Row(Modifier.fillMaxWidth().clickable { cancelling = invite }, verticalAlignment = Alignment.CenterVertically) {
                Text(invite.email, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
                Text(stringResource(R.string.invited), color = neutrals.textSecondary)
            }
        }
        if (full) {
            Row(Modifier.fillMaxWidth().clickable(onClick = onFull), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Icon(Icons.Rounded.Lock, null, tint = neutrals.textTertiary, modifier = Modifier.size(18.dp))
                Text(stringResource(R.string.group_is_full), color = neutrals.textSecondary, modifier = Modifier.weight(1f))
            }
        } else EmailRow(busy, onInvite)
    }
    cancelling?.let { invite ->
        AlertDialog(
            onDismissRequest = { cancelling = null },
            title = { Text(stringResource(R.string.cancel_invite_q, invite.email)) },
            confirmButton = { TextButton(onClick = { cancelling = null; onCancel(invite) }) { Text(stringResource(R.string.cancel_invitation), color = MaterialTheme.colorScheme.error) } },
            dismissButton = { TextButton(onClick = { cancelling = null }) { Text(stringResource(R.string.cancel)) } },
        )
    }
}

/** An address typed straight into the list; sending it creates the invitation. */
@Composable
private fun EmailRow(busy: Boolean, onSubmit: (String) -> Unit) {
    var draft by remember { mutableStateOf("") }
    val email = draft.trim()
    fun commit() {
        if (!isEmail(email)) return
        draft = ""
        onSubmit(email)
    }
    TextField(
        draft, { draft = it }, enabled = !busy, singleLine = true,
        placeholder = { Text("name@example.com", color = Syncday.colors.neutrals.textTertiary) },
        leadingIcon = { Icon(Icons.Rounded.MailOutline, null, tint = Syncday.colors.accent.base) },
        trailingIcon = { IconButton(onClick = ::commit, enabled = isEmail(email)) { Icon(Icons.AutoMirrored.Rounded.Send, stringResource(R.string.invite)) } },
        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email, imeAction = ImeAction.Send),
        keyboardActions = KeyboardActions(onSend = { commit() }),
        colors = TextFieldDefaults.colors(
            focusedContainerColor = Color.Transparent, unfocusedContainerColor = Color.Transparent, disabledContainerColor = Color.Transparent,
            focusedIndicatorColor = Color.Transparent, unfocusedIndicatorColor = Color.Transparent, disabledIndicatorColor = Color.Transparent,
        ),
        modifier = Modifier.fillMaxWidth(),
    )
}
