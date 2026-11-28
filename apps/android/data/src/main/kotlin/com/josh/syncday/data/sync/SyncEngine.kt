package com.josh.syncday.data.sync

import android.util.Log
import com.josh.syncday.core.domain.Activity
import com.josh.syncday.core.domain.ActivityPreset
import com.josh.syncday.core.domain.UserSettings
import com.josh.syncday.core.domain.activityPresets
import com.josh.syncday.core.newId
import com.josh.syncday.data.api.Account
import com.josh.syncday.data.api.ApiClient
import com.josh.syncday.data.api.OfflineException
import com.josh.syncday.data.api.SignedOutException
import com.josh.syncday.data.auth.Session
import com.josh.syncday.data.db.RowEntity
import com.josh.syncday.data.db.StateEntity
import com.josh.syncday.data.db.Store
import com.josh.syncday.data.db.Table
import com.josh.syncday.data.db.Tables
import com.josh.syncday.data.db.stamp
import com.josh.syncday.data.db.wireJson
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.boolean
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.contentOrNull
import java.net.URLEncoder

sealed interface SyncOutcome {
    data class Synced(val pushed: Int, val pulled: Int, val rejected: Int) : SyncOutcome
    data object Offline : SyncOutcome
    data object SignedOut : SyncOutcome
    data class Failed(val message: String) : SyncOutcome
}

data class SyncStatus(val running: Boolean = false, val last: SyncOutcome? = null)

/**
 * Pushes what changed on the phone and pulls what changed elsewhere. One round
 * runs at a time; asking while one is under way waits for that one.
 */
class SyncEngine(
    private val store: Store,
    private val api: ApiClient,
    private val session: Session,
    /** The starter activities' names in the person's language. */
    private val presetName: (ActivityPreset) -> String,
) {
    private val _status = MutableStateFlow(SyncStatus())
    val status: StateFlow<SyncStatus> = _status.asStateFlow()

    @Volatile
    private var inFlight: CompletableDeferred<SyncOutcome>? = null

    suspend fun sync(): SyncOutcome {
        inFlight?.let { return it.await() }
        val round = CompletableDeferred<SyncOutcome>()
        inFlight = round
        _status.value = _status.value.copy(running = true)
        val outcome = try {
            run()
        } catch (_: OfflineException) {
            SyncOutcome.Offline
        } catch (_: SignedOutException) {
            SyncOutcome.SignedOut
        } catch (error: Exception) {
            Log.w("Sync", "Sync failed", error)
            SyncOutcome.Failed(error.message ?: error.toString())
        }
        _status.value = SyncStatus(running = false, last = outcome)
        inFlight = null
        round.complete(outcome)
        return outcome
    }

    private suspend fun run(): SyncOutcome {
        val account = session.account.value ?: return SyncOutcome.SignedOut
        if (!session.isSignedIn) return SyncOutcome.SignedOut
        var pulled = 0
        if (store.dao.state(CURSOR) == null) {
            pulled += pull()
            seedIfEmpty(account)
        }
        val (pushed, rejected) = push()
        pulled += pull()
        dropOrphanedPlans()
        return SyncOutcome.Synced(pushed, pulled, rejected)
    }

    /** Sends pending rows in batches of at most 500, as the server allows. */
    private suspend fun push(): Pair<Int, Int> {
        var pushed = 0
        var rejectedCount = 0
        while (true) {
            val batch = LinkedHashMap<Table<*>, List<RowEntity>>()
            var room = BATCH
            for (table in Tables.synced) {
                if (room == 0) break
                val rows = store.dao.pending(table.name, room)
                if (rows.isNotEmpty()) {
                    batch[table] = rows
                    room -= rows.size
                }
            }
            if (batch.isEmpty()) break
            val changes = JsonObject(batch.entries.associate { (table, rows) ->
                table.name to JsonArray(rows.map { wireJson.parseToJsonElement(it.json) })
            })
            val answer = api.send("POST", "/v1/sync/push", JsonObject(mapOf("changes" to changes)), JsonObject.serializer())
            val rejected = answer["rejected"]?.jsonObject.orEmpty().mapValues { (_, ids) ->
                ids.jsonArray.mapNotNull { it.jsonPrimitive.contentOrNull }.toSet()
            }
            for ((table, rows) in batch) {
                val refused = rejected[table.name].orEmpty()
                if (refused.isNotEmpty()) {
                    store.dao.delete(table.name, refused.toList())
                    store.dao.clearState(CURSOR)
                    rejectedCount += refused.size
                    Log.w("Sync", "The server refused ${refused.size} ${table.name} rows")
                }
                for (row in rows) if (row.id !in refused) store.dao.markSynced(table.name, row.id, row.updatedAt)
                pushed += rows.size - refused.size
            }
            if (batch.values.sumOf { it.size } < BATCH) break
        }
        return pushed to rejectedCount
    }

    private suspend fun pull(): Int {
        var applied = 0
        repeat(MAX_PAGES) {
            val since = store.dao.state(CURSOR)
            val path = "/v1/sync/pull" + (since?.let { "?since=" + URLEncoder.encode(it, "UTF-8") } ?: "")
            val page = api.get(path, JsonObject.serializer())
            val changes = page["changes"]?.jsonObject.orEmpty()
            for (table in Tables.all) applied += apply(table, changes[table.name]?.jsonArray.orEmpty())
            val groupIds = page["groupIds"]?.jsonArray?.mapNotNull { it.jsonPrimitive.contentOrNull }
            if (groupIds != null) purgeLeftGroups(groupIds)
            page["cursor"]?.jsonPrimitive?.contentOrNull?.let { store.dao.setState(StateEntity(CURSOR, it)) }
            if (page["hasMore"]?.jsonPrimitive?.boolean != true) return applied
        }
        return applied
    }

    /** Last write wins on the time each row was edited: an incoming row lands only if it is strictly newer. */
    private suspend fun <T : Any> apply(table: Table<T>, rows: List<JsonElement>): Int {
        if (rows.isEmpty()) return 0
        val incoming = rows.mapNotNull { element ->
            val value = runCatching { wireJson.decodeFromJsonElement(table.serializer, element) }
                .onFailure { Log.w("Sync", "Skipped an unreadable ${table.name} row", it) }
                .getOrNull() ?: return@mapNotNull null
            store.entity(table, value, json = element.toString(), status = if (table.synced) "synced" else "mirror")
        }
        var written = 0
        for (chunk in incoming.chunked(400)) {
            val existing = store.dao.getAll(table.name, chunk.map { it.id }).associateBy { it.id }
            val newer = chunk.filter { row -> existing[row.id]?.let { row.updatedAt > it.updatedAt } ?: true }
            store.dao.upsert(newer)
            written += newer.size
        }
        return written
    }

    /** The server never sends a group that is gone; the membership list is how the phone learns it. */
    private suspend fun purgeLeftGroups(groupIds: List<String>) {
        val tables = Tables.all.filter { it.groupScoped || it === Tables.groups || it === Tables.members }.map { it.name }
        if (groupIds.isEmpty()) store.dao.purgeAllGroups(tables) else store.dao.purgeGroupsExcept(tables, groupIds)
    }

    /** A new account starts with its settings row and the starter activities. */
    private suspend fun seedIfEmpty(account: Account) {
        val now = stamp()
        if (store.get(Tables.settings, account.id) == null) {
            store.save(Tables.settings, UserSettings(id = account.id, createdAt = now, updatedAt = now))
        }
        if (store.live(Tables.activities).none { it.groupId == null }) {
            store.save(Tables.activities, activityPresets.mapIndexed { index, preset ->
                Activity(newId(), presetName(preset), preset.symbol, preset.color, preset.defaultDurationMin, index, createdAt = now, updatedAt = now)
            })
        }
    }

    /** A personal plan whose activity was deleted elsewhere goes too. */
    private suspend fun dropOrphanedPlans() {
        val deleted = store.all(Tables.activities).filter { it.isDeleted && it.groupId == null }.map { it.id }.toSet()
        if (deleted.isEmpty()) return
        val now = stamp()
        val orphans = store.live(Tables.rules).filter { it.groupId == null && it.activityId in deleted }
        store.save(Tables.rules, orphans.map { it.copy(deletedAt = now, updatedAt = now) })
    }

    /** The phone now holds this account's data: anything left from another account is wiped first. */
    suspend fun adopt(account: Account) {
        if (store.dao.state(OWNER) != account.id) {
            store.dao.wipe()
            store.dao.setState(StateEntity(OWNER, account.id))
        }
    }

    suspend fun wipe() = store.dao.wipe()

    companion object {
        const val CURSOR = "syncCursor"
        const val OWNER = "dataOwner"
        private const val BATCH = 500
        private const val MAX_PAGES = 50
    }
}
