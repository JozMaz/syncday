package com.josh.syncday.data.query

import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.core.domain.Plan
import com.josh.syncday.core.groups.AccessLookup
import com.josh.syncday.core.groups.GroupAccess
import com.josh.syncday.core.groups.GroupMember
import com.josh.syncday.core.groups.GroupRole
import com.josh.syncday.core.groups.Profile
import com.josh.syncday.core.groups.ScheduleGroup
import com.josh.syncday.core.groups.accessLookup
import com.josh.syncday.core.groups.canWriteEvents
import com.josh.syncday.core.groups.displayName
import com.josh.syncday.core.groups.groupColour
import com.josh.syncday.core.groups.profileColour
import com.josh.syncday.data.api.Account
import com.josh.syncday.data.db.Store
import com.josh.syncday.data.db.Tables
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.combine

/** A group with the people in it, as the viewer sees it. */
data class GroupState(val group: ScheduleGroup, val members: List<GroupMember>, val role: GroupRole?) {
    val colour: ColorKey get() = groupColour(group.id)
    val access: GroupAccess? get() = role?.let { GroupAccess(group.id, group.eventPolicy, it) }
    val canWrite: Boolean get() = canWriteEvents(access)
    val isOwner: Boolean get() = role == GroupRole.owner
    /** Group features go by the owner's plan, not the viewer's. */
    val isPro: Boolean get() = group.ownerPlan != Plan.free
}

/**
 * Who is who: the viewer, their groups and everyone in them. Names, colours and
 * write access are all answered here so screens never work them out themselves.
 */
data class Directory(val viewer: Account?, val groups: List<GroupState>, val profiles: Map<String, Profile>) {
    val viewerId: String? get() = viewer?.id
    val access: AccessLookup = accessLookup(groups.mapNotNull { it.access })
    private val byId = groups.associateBy { it.group.id }

    fun group(id: String?): GroupState? = id?.let(byId::get)

    fun groupName(id: String?): String? = group(id)?.group?.name

    fun isViewer(userId: String?): Boolean = userId == null || userId == viewerId

    /** A person's name, or null when it is unknown, for the screen to say "Someone". */
    fun name(userId: String?): String? {
        if (userId == null || userId == viewerId) return viewer?.let { listOfNotNull(it.firstName, it.lastName).joinToString(" ").ifEmpty { it.email } }
        return profiles[userId]?.displayName
    }

    fun firstName(userId: String?): String? =
        if (userId == null || userId == viewerId) viewer?.firstName else profiles[userId]?.firstName ?: name(userId)

    fun colour(userId: String?): ColorKey {
        if (userId == null || userId == viewerId) return viewer?.color ?: ColorKey.blue
        return profileColour(userId, profiles[userId]?.color)
    }

    fun profile(userId: String?): Profile? = userId?.let(profiles::get)

    /** Groups the viewer may add events to, in name order. */
    val writable: List<GroupState> get() = groups.filter { it.canWrite }

    companion object {
        val Empty = Directory(null, emptyList(), emptyMap())
    }
}

fun directoryFlow(store: Store, account: Flow<Account?>): Flow<Directory> = combine(
    account,
    store.observeLive(Tables.groups),
    store.observeLive(Tables.members),
    store.observe(Tables.profiles),
) { viewer, groups, members, profiles ->
    val byGroup = members.groupBy { it.groupId }
    Directory(
        viewer = viewer,
        groups = groups.sortedBy { it.name.lowercase() }.map { group ->
            val people = byGroup[group.id].orEmpty()
            GroupState(group, people, people.firstOrNull { it.userId == viewer?.id }?.role)
        },
        profiles = profiles.associateBy { it.id },
    )
}
