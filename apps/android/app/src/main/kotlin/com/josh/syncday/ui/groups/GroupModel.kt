package com.josh.syncday.ui.groups

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.groups.EventPolicy
import com.josh.syncday.core.groups.GroupRole
import com.josh.syncday.core.time.Minutes
import com.josh.syncday.data.api.ApiException
import com.josh.syncday.data.api.InviteRow
import com.josh.syncday.data.api.SentInvite
import com.josh.syncday.ui.root.say

/**
 * Everything the group screen changes. Membership and settings are the
 * server's, so each change goes there and the mirror is refreshed straight after.
 */
class GroupModel(private val container: AppContainer, private val context: Context, val groupId: String) {
    var invites by mutableStateOf(emptyList<InviteRow>())
        private set
    var busy by mutableStateOf(false)
        private set
    var error by mutableStateOf<String?>(null)
    /** A member or seat limit was reached; the screen explains Pro instead of showing an error. */
    var limited by mutableStateOf(false)

    private val api get() = container.groupsApi

    /** Only the owner may list who has been invited. */
    suspend fun loadInvites(isOwner: Boolean) {
        invites = if (isOwner) runCatching { api.invites(groupId) }.getOrDefault(emptyList()) else emptyList()
    }

    suspend fun rename(name: String) = run { api.update(groupId, name = name) }
    suspend fun setPolicy(policy: EventPolicy) = run { api.update(groupId, policy = policy) }
    suspend fun setWorkHours(from: Minutes, to: Minutes) = run { api.update(groupId, workHours = from to to) }
    suspend fun clearWorkHours() = run { api.update(groupId, clearWorkHours = true) }
    suspend fun setShareBusy(on: Boolean) = run { api.setSharing(groupId, on) }
    suspend fun setRole(userId: String, role: GroupRole) = run { api.setRole(groupId, userId, role) }
    suspend fun remove(userId: String) = run { api.removeMember(groupId, userId) }

    /** Creates the invitation and returns it for the share sheet. */
    suspend fun invite(email: String): SentInvite? = run {
        api.invite(groupId, email).also { loadInvites(true) }
    }

    suspend fun cancelInvite(inviteId: String) = run {
        api.cancelInvite(groupId, inviteId)
        loadInvites(true)
    }

    /** Deleting or leaving; returns what to tell the person, or null when it worked. */
    suspend fun exit(deleting: Boolean): String? {
        busy = true
        error = null
        return try {
            if (deleting) api.delete(groupId) else api.leave(groupId)
            container.coordinator.syncNow()
            null
        } catch (failure: Exception) {
            context.say(failure)
        } finally {
            busy = false
        }
    }

    private suspend fun <T> run(action: suspend () -> T): T? {
        busy = true
        error = null
        return try {
            action().also { container.coordinator.syncNow() }
        } catch (failure: Exception) {
            if (failure is ApiException && failure.isLimit) limited = true else error = context.say(failure)
            null
        } finally {
            busy = false
        }
    }
}

/** Opens the share sheet with a line saying who invites whom where, then the link, which chat apps turn into a card. */
fun shareInvite(context: Context, from: String, group: String, invite: SentInvite) {
    val text = inviteLine(context, from, group, invite.kind) + "\n\n" + invite.link
    context.startActivity(
        android.content.Intent.createChooser(
            android.content.Intent(android.content.Intent.ACTION_SEND).setType("text/plain").putExtra(android.content.Intent.EXTRA_TEXT, text),
            null,
        ),
    )
}

private fun inviteLine(context: Context, from: String, group: String, kind: String): String {
    if (from.isBlank()) {
        return context.getString(
            when (kind) {
                "family" -> R.string.invite_message_family_unnamed
                "team" -> R.string.invite_message_team_unnamed
                else -> R.string.invite_message_group_unnamed
            },
            group,
        )
    }
    return context.getString(
        when (kind) {
            "family" -> R.string.invite_message_family
            "team" -> R.string.invite_message_team
            else -> R.string.invite_message_group
        },
        from,
        group,
    )
}
