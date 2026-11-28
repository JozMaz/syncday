package com.josh.syncday.data.db

import android.content.Context
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.Transaction
import androidx.room.Upsert
import kotlinx.coroutines.flow.Flow

/**
 * Every synced and mirrored row lives here as the JSON the server speaks, with
 * the few fields queries filter on copied into columns. Rows go to the server
 * exactly as they were written, and fields a newer server adds survive a round trip.
 */
@Entity(
    tableName = "rows",
    primaryKeys = ["tbl", "id"],
    indices = [Index("tbl", "syncStatus"), Index("tbl", "ref"), Index("tbl", "day"), Index("tbl", "groupId")],
)
data class RowEntity(
    val tbl: String,
    val id: String,
    val json: String,
    val updatedAt: String,
    val deletedAt: String?,
    val groupId: String?,
    /** The row it hangs off: a rule, a habit or an activity, by table. */
    val ref: String?,
    /** The day it is about, as `YYYY-MM-DD`, by table. */
    val day: String?,
    /** `pending` until the server has it, `synced` after, `mirror` for rows only the server writes. */
    val syncStatus: String,
)

/** Small values that belong to the data, not to the person's preferences: the sync cursor, the owner. */
@Entity(tableName = "state")
data class StateEntity(@PrimaryKey val key: String, val value: String)

@Dao
interface RowDao {
    @Query("SELECT * FROM rows WHERE tbl = :tbl")
    fun observe(tbl: String): Flow<List<RowEntity>>

    @Query("SELECT * FROM rows WHERE tbl = :tbl")
    suspend fun all(tbl: String): List<RowEntity>

    @Query("SELECT * FROM rows WHERE tbl = :tbl AND ref = :ref")
    suspend fun byRef(tbl: String, ref: String): List<RowEntity>

    @Query("SELECT * FROM rows WHERE tbl = :tbl AND id = :id")
    suspend fun get(tbl: String, id: String): RowEntity?

    @Query("SELECT * FROM rows WHERE tbl = :tbl AND id IN (:ids)")
    suspend fun getAll(tbl: String, ids: List<String>): List<RowEntity>

    @Query("SELECT * FROM rows WHERE syncStatus = 'pending' AND tbl = :tbl LIMIT :limit")
    suspend fun pending(tbl: String, limit: Int): List<RowEntity>

    @Query("SELECT COUNT(*) FROM rows WHERE syncStatus = 'pending'")
    fun observePendingCount(): Flow<Int>

    @Query("SELECT COUNT(*) FROM rows WHERE syncStatus = 'pending'")
    suspend fun pendingCount(): Int

    @Upsert
    suspend fun upsert(rows: List<RowEntity>)

    @Query("UPDATE rows SET syncStatus = 'synced' WHERE tbl = :tbl AND id = :id AND updatedAt = :updatedAt")
    suspend fun markSynced(tbl: String, id: String, updatedAt: String)

    @Query("DELETE FROM rows WHERE tbl = :tbl AND id IN (:ids)")
    suspend fun delete(tbl: String, ids: List<String>)

    @Query("DELETE FROM rows WHERE tbl IN (:tables) AND groupId IS NOT NULL AND groupId NOT IN (:groupIds)")
    suspend fun purgeGroupsExcept(tables: List<String>, groupIds: List<String>)

    @Query("DELETE FROM rows WHERE tbl IN (:tables) AND groupId IS NOT NULL")
    suspend fun purgeAllGroups(tables: List<String>)

    @Query("DELETE FROM rows WHERE tbl = :tbl AND id NOT IN (:ids)")
    suspend fun deleteExcept(tbl: String, ids: List<String>)

    @Query("DELETE FROM rows WHERE tbl = :tbl")
    suspend fun deleteTable(tbl: String)

    @Query("DELETE FROM rows")
    suspend fun clear()

    @Query("SELECT value FROM state WHERE `key` = :key")
    suspend fun state(key: String): String?

    @Query("SELECT value FROM state WHERE `key` = :key")
    fun observeState(key: String): Flow<String?>

    @Upsert
    suspend fun setState(entry: StateEntity)

    @Query("DELETE FROM state WHERE `key` = :key")
    suspend fun clearState(key: String)

    @Query("DELETE FROM state")
    suspend fun clearAllState()

    @Transaction
    suspend fun wipe() {
        clear()
        clearAllState()
    }
}

@Database(entities = [RowEntity::class, StateEntity::class], version = 1, exportSchema = true)
abstract class AppDatabase : RoomDatabase() {
    abstract fun rows(): RowDao

    companion object {
        fun open(context: Context): AppDatabase =
            Room.databaseBuilder(context, AppDatabase::class.java, "syncday.db").build()

        fun inMemory(context: Context): AppDatabase =
            Room.inMemoryDatabaseBuilder(context, AppDatabase::class.java).build()
    }
}
