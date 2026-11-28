package com.josh.syncday.data.repo

import com.josh.syncday.core.domain.Activity
import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.core.domain.findEquivalentActivity
import com.josh.syncday.core.newId
import com.josh.syncday.core.time.Minutes
import com.josh.syncday.data.db.Store
import com.josh.syncday.data.db.Tables
import com.josh.syncday.data.db.edit
import com.josh.syncday.data.db.stamp
import com.josh.syncday.data.db.tombstone

data class ActivityDraft(
    val name: String,
    val symbol: String,
    val color: ColorKey,
    val defaultDurationMin: Minutes = 60,
    val sortOrder: Int = 0,
    val groupId: String? = null,
)

class ActivityRepository(private val store: Store) {
    suspend fun create(draft: ActivityDraft): Activity {
        val now = stamp()
        val activity = Activity(newId(), draft.name.trim(), draft.symbol, draft.color, draft.defaultDurationMin, draft.sortOrder, groupId = draft.groupId, createdAt = now, updatedAt = now)
        store.save(Tables.activities, activity)
        return activity
    }

    suspend fun update(id: String, change: (Activity) -> Activity) = store.edit(Tables.activities, id, change = change)

    suspend fun setArchived(id: String, archived: Boolean) = update(id) { it.copy(isArchived = archived) }

    /** How many live plans use it, for the deletion warning. */
    suspend fun usage(id: String): Int = store.live(Tables.rules).count { it.activityId == id }

    /** Deletes the activity with every plan that uses it; one-day changes borrowing it fall back to their plan's. */
    suspend fun delete(id: String) {
        val now = stamp()
        val ruleIds = store.live(Tables.rules).filter { it.activityId == id }.map { it.id }.toSet()
        store.tombstone(Tables.rules, ruleIds, now)
        val overrides = store.live(Tables.overrides)
        store.tombstone(Tables.overrides, overrides.filter { it.ruleId in ruleIds }.map { it.id }, now)
        for (borrowed in overrides.filter { it.activityId == id && it.ruleId !in ruleIds }) {
            store.edit(Tables.overrides, borrowed.id, now) { it.copy(activityId = null) }
        }
        store.tombstone(Tables.activities, listOf(id), now)
    }

    suspend fun reorder(orderedIds: List<String>) {
        val now = stamp()
        orderedIds.forEachIndexed { index, id -> store.edit(Tables.activities, id, now) { it.copy(sortOrder = index) } }
    }

    /** A group event needs a group activity: a personal pick is matched or copied into the group. */
    suspend fun ensureInGroup(activityId: String, groupId: String?): String {
        groupId ?: return activityId
        val activity = store.get(Tables.activities, activityId) ?: return activityId
        if (activity.groupId == groupId) return activityId
        val inGroup = store.live(Tables.activities).filter { it.groupId == groupId }
        findEquivalentActivity(inGroup, activity)?.let { return it.id }
        return create(ActivityDraft(activity.name, activity.symbol, activity.color, activity.defaultDurationMin, activity.sortOrder, groupId)).id
    }

    /** The person's own activity that looks like this one, made if there is none yet. */
    suspend fun ensurePersonal(activityId: String): String {
        val activity = store.get(Tables.activities, activityId) ?: return activityId
        if (activity.groupId == null) return activityId
        val personal = store.live(Tables.activities).filter { it.groupId == null }
        findEquivalentActivity(personal, activity)?.let { return it.id }
        return create(ActivityDraft(activity.name, activity.symbol, activity.color, activity.defaultDurationMin, personal.size)).id
    }
}
