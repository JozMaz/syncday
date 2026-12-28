package com.josh.syncday.data.api

import com.josh.syncday.core.groups.EventPolicy
import com.josh.syncday.core.groups.GroupInvite
import com.josh.syncday.core.groups.GroupMember
import com.josh.syncday.core.groups.GroupRole
import com.josh.syncday.core.groups.InvitePreview
import com.josh.syncday.core.groups.ScheduleGroup
import com.josh.syncday.core.time.Minutes
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

@Serializable
data class CreatedGroup(val group: ScheduleGroup, val member: GroupMember)

@Serializable
data class SentInvite(
    val invite: InviteRow,
    val link: String,
    val emailed: Boolean = false,
    val groupName: String = "",
    val invitedByName: String? = null,
    /** How the share is worded: family, team or group, from the inviter's account type. */
    val kind: String = "group",
)

@Serializable
data class InviteRow(val id: String, val email: String, val role: GroupRole = GroupRole.member, val expiresAt: String, val createdAt: String = "", val status: String = "pending")

@Serializable
private data class InviteList(val invites: List<InviteRow> = emptyList())

@Serializable
private data class PendingList(val invites: List<GroupInvite> = emptyList())

@Serializable
data class BusyBlock(override val startMinute: Minutes, override val endMinute: Minutes, val title: String? = null, val ruleId: String? = null) : com.josh.syncday.core.domain.TimeSpan

@Serializable
data class MemberAvailability(val userId: String, val shareBusy: Boolean = true, val busy: List<BusyBlock> = emptyList())

@Serializable
data class Availability(val date: String, val members: List<MemberAvailability> = emptyList())

@Serializable
data class MemberCounts(val userId: String, val planned: Int = 0, val done: Int = 0, val missed: Int = 0)

@Serializable
data class TeamProgress(val from: String, val to: String, val days: Int = 0, val members: List<MemberCounts> = emptyList())

@Serializable
private data class Sharing(val shareBusy: Boolean)

/** Groups are made, changed and joined through the API; their rows then come down by sync. */
class GroupEndpoints(private val api: ApiClient) {
    suspend fun create(name: String): CreatedGroup =
        api.send("POST", "/v1/groups", buildJsonObject { put("name", name.trim()) }, CreatedGroup.serializer())

    suspend fun update(groupId: String, name: String? = null, policy: EventPolicy? = null, workHours: Pair<Minutes, Minutes>? = null, clearWorkHours: Boolean = false) {
        api.send("PATCH", "/v1/groups/$groupId", buildJsonObject {
            name?.let { put("name", it.trim()) }
            policy?.let { put("eventPolicy", it.name) }
            when {
                workHours != null -> {
                    put("workFrom", workHours.first)
                    put("workTo", workHours.second)
                }
                clearWorkHours -> {
                    put("workFrom", JsonNull)
                    put("workTo", JsonNull)
                }
            }
        })
    }

    suspend fun delete(groupId: String) = api.send("DELETE", "/v1/groups/$groupId")

    suspend fun leave(groupId: String) = api.send("POST", "/v1/groups/$groupId/leave", JsonObject(emptyMap()))

    suspend fun setRole(groupId: String, userId: String, role: GroupRole) =
        api.send("PATCH", "/v1/groups/$groupId/members/$userId", buildJsonObject { put("role", role.name) })

    suspend fun removeMember(groupId: String, userId: String) = api.send("DELETE", "/v1/groups/$groupId/members/$userId")

    suspend fun invites(groupId: String): List<InviteRow> = api.get("/v1/groups/$groupId/invites", InviteList.serializer()).invites

    suspend fun invite(groupId: String, email: String, role: GroupRole = GroupRole.member): SentInvite = api.send(
        "POST", "/v1/groups/$groupId/invites",
        buildJsonObject {
            put("email", email.trim())
            put("role", role.name)
        },
        SentInvite.serializer(),
    )

    suspend fun cancelInvite(groupId: String, inviteId: String) = api.send("DELETE", "/v1/groups/$groupId/invites/$inviteId")

    suspend fun pending(): List<GroupInvite> = api.get("/v1/invites/pending", PendingList.serializer()).invites

    suspend fun inspect(token: String): InvitePreview =
        api.send("POST", "/v1/invites/inspect", buildJsonObject { put("token", token) }, InvitePreview.serializer())

    suspend fun acceptLink(token: String): GroupInvite =
        api.send("POST", "/v1/invites/accept", buildJsonObject { put("token", token) }, GroupInvite.serializer())

    suspend fun accept(inviteId: String): GroupInvite =
        api.send("POST", "/v1/invites/$inviteId/accept", JsonObject(emptyMap()), GroupInvite.serializer())

    suspend fun decline(inviteId: String) = api.send("POST", "/v1/invites/$inviteId/decline", JsonObject(emptyMap()))

    suspend fun availability(groupId: String, date: String): Availability =
        api.get("/v1/groups/$groupId/availability?date=$date", Availability.serializer())

    suspend fun progress(groupId: String, from: String, to: String): TeamProgress =
        api.get("/v1/groups/$groupId/progress?from=$from&to=$to", TeamProgress.serializer())

    suspend fun setSharing(groupId: String, shareBusy: Boolean) =
        api.send("PATCH", "/v1/groups/$groupId/sharing", buildJsonObject { put("shareBusy", shareBusy) })
}
