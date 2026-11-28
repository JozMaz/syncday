@file:Suppress("EnumEntryName")

package com.josh.syncday.core.groups

import com.josh.syncday.core.domain.AccountType
import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.core.domain.Day
import com.josh.syncday.core.domain.Plan
import com.josh.syncday.core.domain.SharedRow
import com.josh.syncday.core.domain.SyncRow
import com.josh.syncday.core.domain.Timestamp
import com.josh.syncday.core.time.Minutes
import kotlinx.serialization.Serializable

@Serializable
enum class GroupRole { owner, editor, member }

@Serializable
enum class EventPolicy { owner, editors, everyone }

/** A group as the server mirrors it; the phone never writes these rows itself. */
@Serializable
data class ScheduleGroup(
    override val id: String,
    val name: String,
    val ownerId: String,
    val eventPolicy: EventPolicy = EventPolicy.everyone,
    val ownerPlan: Plan = Plan.free,
    val workFrom: Minutes? = null,
    val workTo: Minutes? = null,
    override val createdAt: Timestamp = "",
    override val updatedAt: Timestamp,
    override val deletedAt: Timestamp? = null,
) : SyncRow

@Serializable
data class GroupMember(
    override val id: String,
    val groupId: String,
    val userId: String,
    val role: GroupRole = GroupRole.member,
    val shareBusy: Boolean = true,
    override val createdAt: Timestamp = "",
    override val updatedAt: Timestamp,
    override val deletedAt: Timestamp? = null,
) : SyncRow

/** Someone in one of the viewer's groups. Profiles are never tombstoned. */
@Serializable
data class Profile(
    val id: String,
    val email: String? = null,
    val firstName: String? = null,
    val lastName: String? = null,
    val avatarUrl: String? = null,
    val color: ColorKey? = null,
    val updatedAt: Timestamp,
)

@Serializable
enum class InviteStatus { pending, accepted, revoked }

@Serializable
data class GroupInvite(
    val id: String,
    val groupId: String = "",
    val groupName: String = "",
    val email: String,
    val invitedByName: String? = null,
    val role: GroupRole = GroupRole.member,
    val status: InviteStatus = InviteStatus.pending,
    val expiresAt: Timestamp,
    val createdAt: Timestamp = "",
)

@Serializable
data class InvitePreview(val groupName: String, val invitedByName: String? = null, val role: GroupRole, val memberCount: Int)

@Serializable
enum class RsvpAnswer { going, maybe, no }

@Serializable
data class EventResponse(
    override val id: String,
    val ruleId: String,
    val occurrenceDate: Day,
    val answer: RsvpAnswer,
    override val groupId: String? = null,
    override val authorId: String? = null,
    override val createdAt: Timestamp,
    override val updatedAt: Timestamp,
    override val deletedAt: Timestamp? = null,
) : SharedRow

/** An announcement to everyone in a group. */
@Serializable
data class GroupNote(
    override val id: String,
    val text: String,
    override val groupId: String? = null,
    override val authorId: String? = null,
    override val createdAt: Timestamp,
    override val updatedAt: Timestamp,
    override val deletedAt: Timestamp? = null,
) : SharedRow

data class RsvpSummary(val going: List<String> = emptyList(), val maybe: List<String> = emptyList(), val no: List<String> = emptyList()) {
    operator fun get(answer: RsvpAnswer): List<String> = when (answer) {
        RsvpAnswer.going -> going
        RsvpAnswer.maybe -> maybe
        RsvpAnswer.no -> no
    }
}

/** Each person's latest answer for one occurrence; a null author is the viewer. */
fun summarizeRsvp(responses: List<EventResponse>, ruleId: String, date: java.time.LocalDate, viewerId: String?): Pair<RsvpSummary, RsvpAnswer?> {
    val order = mutableListOf<String>()
    val latest = HashMap<String, EventResponse>()
    for (response in responses) {
        if (response.isDeleted || response.ruleId != ruleId || response.occurrenceDate != date) continue
        val who = response.authorId ?: viewerId ?: continue
        val current = latest[who]
        if (current == null) {
            order += who
            latest[who] = response
        } else if (response.updatedAt > current.updatedAt) {
            latest[who] = response
        }
    }
    val byAnswer = order.groupBy { latest.getValue(it).answer }
    val summary = RsvpSummary(byAnswer[RsvpAnswer.going].orEmpty(), byAnswer[RsvpAnswer.maybe].orEmpty(), byAnswer[RsvpAnswer.no].orEmpty())
    return summary to viewerId?.let { latest[it]?.answer }
}

data class GroupAccess(val groupId: String, val policy: EventPolicy, val role: GroupRole)

fun interface AccessLookup {
    operator fun invoke(groupId: String): GroupAccess?
}

fun accessLookup(entries: List<GroupAccess>): AccessLookup {
    val byId = entries.associateBy { it.groupId }
    return AccessLookup { byId[it] }
}

fun canWriteEvents(access: GroupAccess?): Boolean {
    access ?: return false
    if (access.role == GroupRole.owner) return true
    return when (access.policy) {
        EventPolicy.owner -> false
        EventPolicy.editors -> access.role == GroupRole.editor
        EventPolicy.everyone -> true
    }
}

fun canManageGroup(access: GroupAccess?): Boolean = access?.role == GroupRole.owner

fun canEditShared(row: SharedRow, viewerId: String, access: AccessLookup): Boolean {
    val groupId = row.groupId ?: return row.authorId == null || row.authorId == viewerId
    return canWriteEvents(access(groupId))
}

fun canEditShared(groupId: String?, authorId: String?, viewerId: String, access: AccessLookup): Boolean {
    groupId ?: return authorId == null || authorId == viewerId
    return canWriteEvents(access(groupId))
}

fun canMoveShared(row: SharedRow, target: String?, viewerId: String, access: AccessLookup): Boolean {
    if (!canEditShared(row, viewerId, access)) return false
    if (target == row.groupId || target == null) return true
    return canWriteEvents(access(target))
}

data class GroupLimits(val maxOwnedGroups: Int, val maxMembers: Int)

fun groupLimits(plan: Plan): GroupLimits = when (plan) {
    Plan.free -> GroupLimits(1, 3)
    Plan.pro -> GroupLimits(Int.MAX_VALUE, 8)
    Plan.team -> GroupLimits(Int.MAX_VALUE, 50)
}

/** Pending invites hold a seat, so a group cannot be over-invited. */
fun seatsLeft(plan: Plan, members: Int, pending: Int): Int = maxOf(0, groupLimits(plan).maxMembers - members - pending)

fun canCreateGroup(plan: Plan, ownedCount: Int): Boolean = ownedCount < groupLimits(plan).maxOwnedGroups

fun canJoin(plan: Plan, members: Int): Boolean = members < groupLimits(plan).maxMembers

val AccountType.defaultEventPolicy: EventPolicy
    get() = when (this) {
        AccountType.personal, AccountType.family -> EventPolicy.everyone
        AccountType.business -> EventPolicy.editors
        AccountType.group -> EventPolicy.owner
    }

/** FNV-1a over UTF-16 units, as every other client and the server compute it. */
private fun hashId(id: String): Int {
    var hash = 0x811c9dc5.toInt()
    for (unit in id) {
        hash = hash xor unit.code
        hash *= 0x01000193
    }
    return hash
}

private fun unsignedMod(hash: Int, size: Int): Int = (hash.toLong() and 0xFFFFFFFFL).rem(size).toInt()

fun defaultProfileColour(id: String): ColorKey = ColorKey.entries[unsignedMod(hashId(id), ColorKey.entries.size)]

private val groupColours = listOf(
    ColorKey.coral, ColorKey.orange, ColorKey.amber, ColorKey.green, ColorKey.teal,
    ColorKey.sky, ColorKey.indigo, ColorKey.violet, ColorKey.magenta, ColorKey.rose,
)

fun groupColour(id: String): ColorKey = groupColours[unsignedMod(hashId(id), groupColours.size)]

fun profileColour(id: String, color: ColorKey?): ColorKey = color ?: defaultProfileColour(id)

fun fullName(firstName: String?, lastName: String?): String? =
    listOfNotNull(firstName, lastName).filter { it.isNotEmpty() }.joinToString(" ").ifEmpty { null }

val Profile.fullName: String? get() = fullName(firstName, lastName)

/** Full name, else email; null when neither is known, for the app to say "Someone". */
val Profile.displayName: String? get() = fullName ?: email

val Profile?.initials: String
    get() {
        this ?: return "?"
        val name = fullName
        if (name != null) return name.split(" ").take(2).joinToString("") { it.firstOrNull()?.uppercase() ?: "" }
        return email?.firstOrNull()?.uppercase() ?: "?"
    }

const val INVITE_TTL_DAYS = 14
const val MAX_EMAIL_LENGTH = 254

fun normaliseEmail(email: String): String = email.trim().lowercase()

private val emailPattern = Regex("[^\\s@]+@[^\\s@.]+(?:\\.[^\\s@.]+)+")

fun isEmail(value: String): Boolean {
    val email = normaliseEmail(value)
    return email.length <= MAX_EMAIL_LENGTH && emailPattern.matches(email)
}
