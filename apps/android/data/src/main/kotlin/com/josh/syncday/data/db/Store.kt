package com.josh.syncday.data.db

import android.util.Log
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.retryWhen
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.map
import kotlinx.serialization.json.Json
import java.time.Instant
import java.time.ZoneOffset
import java.time.format.DateTimeFormatter

/** How rows are written as JSON: unknown keys tolerated, nulls always sent, defaults always written. */
val wireJson = Json {
    ignoreUnknownKeys = true
    explicitNulls = true
    encodeDefaults = true
    coerceInputValues = true
}

private val stampFormat = DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'").withZone(ZoneOffset.UTC)

/**
 * The time a row was written, as JavaScript's `toISOString` prints it, always
 * with three fractional digits: rows are merged by comparing these as text.
 */
fun stamp(now: Instant = Instant.now()): String = stampFormat.format(now)

/** Typed reads and writes over the one rows table. */
class Store(val database: AppDatabase) {
    val dao: RowDao get() = database.rows()

    fun <T : Any> decode(table: Table<T>, row: RowEntity): T? =
        runCatching { wireJson.decodeFromString(table.serializer, row.json) }
            .onFailure { Log.w("Store", "Skipped an unreadable ${table.name} row ${row.id}", it) }
            .getOrNull()

    fun <T : Any> entity(table: Table<T>, value: T, json: String? = null, status: String): RowEntity = RowEntity(
        tbl = table.name,
        id = table.id(value),
        json = json ?: wireJson.encodeToString(table.serializer, value),
        updatedAt = table.updatedAt(value),
        deletedAt = table.deletedAt(value),
        groupId = table.groupId(value),
        ref = table.ref(value),
        day = table.day(value),
        syncStatus = status,
    )

    /** Every row of a table, tombstones included; callers decide what a deletion means. */
    fun <T : Any> observe(table: Table<T>): Flow<List<T>> =
        dao.observe(table.name)
            .retryWhen { cause, attempt ->
                Log.e("Store", "Reading ${table.name} failed; trying again", cause)
                delay(minOf(5_000L, 250L * (attempt + 1)))
                true
            }
            .distinctUntilChanged()
            .map { rows -> rows.mapNotNull { decode(table, it) } }

    /** Live rows only. */
    fun <T : Any> observeLive(table: Table<T>): Flow<List<T>> =
        observe(table).map { list -> list.filter { table.deletedAt(it) == null } }

    suspend fun <T : Any> all(table: Table<T>): List<T> = dao.all(table.name).mapNotNull { decode(table, it) }

    suspend fun <T : Any> live(table: Table<T>): List<T> = all(table).filter { table.deletedAt(it) == null }

    suspend fun <T : Any> get(table: Table<T>, id: String): T? = dao.get(table.name, id)?.let { decode(table, it) }

    suspend fun <T : Any> byRef(table: Table<T>, ref: String): List<T> = dao.byRef(table.name, ref).mapNotNull { decode(table, it) }

    /** Writes rows the person changed, to be pushed. Callers stamp `updatedAt` first. */
    suspend fun <T : Any> save(table: Table<T>, values: List<T>) {
        if (values.isEmpty()) return
        dao.upsert(values.map { entity(table, it, status = "pending") })
    }

    suspend fun <T : Any> save(table: Table<T>, value: T) = save(table, listOf(value))
}

/** Changes one row and stamps it; null when it is not there. */
suspend fun <T : Any> Store.edit(table: Table<T>, id: String, now: String = stamp(), change: (T) -> T): T? {
    val row = get(table, id) ?: return null
    return table.touch(change(row), now).also { save(table, it) }
}

/** Soft-deletes rows: the deletion syncs like any other change. */
suspend fun <T : Any> Store.tombstone(table: Table<T>, ids: Collection<String>, now: String = stamp()) {
    if (ids.isEmpty()) return
    val rows = dao.getAll(table.name, ids.toList()).mapNotNull { decode(table, it) }.filter { table.deletedAt(it) == null }
    save(table, rows.map { table.touch(table.bury(it, now), now) })
}
