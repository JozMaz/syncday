package com.josh.syncday.calendar

import android.Manifest
import android.content.ContentUris
import android.content.Context
import android.content.pm.PackageManager
import android.database.ContentObserver
import android.os.Handler
import android.os.Looper
import android.provider.CalendarContract
import androidx.core.content.ContextCompat
import com.josh.syncday.R
import com.josh.syncday.core.timeline.CalendarAllDay
import com.josh.syncday.core.timeline.CalendarBlock
import com.josh.syncday.core.timeline.calendarAllDay
import com.josh.syncday.core.timeline.calendarBlock
import com.josh.syncday.core.time.toInstant
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.withContext
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.ZoneOffset

/**
 * The phone's own calendars, shown in Today beside the plans. Read only, kept
 * on this phone, never synced and never shared with groups. Off until the
 * person turns it on, and which calendars show is theirs to choose.
 */
class CalendarFeed(private val context: Context) {
    data class Choice(val id: Long, val title: String, val account: String, val color: Int, val isShown: Boolean, val isExtra: Boolean)
    data class Day(val timed: List<CalendarBlock> = emptyList(), val allDay: List<CalendarAllDay> = emptyList())

    private val prefs = context.getSharedPreferences("calendar", Context.MODE_PRIVATE)
    private val _isOn = MutableStateFlow(prefs.getBoolean(ENABLED, false))
    val isOn: StateFlow<Boolean> = _isOn.asStateFlow()
    private var hidden: Set<Long> = prefs.getStringSet(HIDDEN, emptySet()).orEmpty().mapNotNull { it.toLongOrNull() }.toSet()

    /** Bumped whenever events or the chosen calendars change, so what shows them reloads. */
    private val _revision = MutableStateFlow(0)
    val revision: StateFlow<Int> = _revision.asStateFlow()
    private var observing = false

    val hasAccess: Boolean get() = ContextCompat.checkSelfPermission(context, Manifest.permission.READ_CALENDAR) == PackageManager.PERMISSION_GRANTED
    val isShowing: Boolean get() = _isOn.value && hasAccess

    fun setOn(on: Boolean) {
        prefs.edit().putBoolean(ENABLED, on).apply()
        _isOn.value = on
        bump()
    }

    /** Access can change in system settings while the app is away. */
    fun bump() {
        if (hasAccess && !observing) observe()
        _revision.value++
    }

    private fun observe() {
        observing = true
        context.contentResolver.registerContentObserver(
            CalendarContract.CONTENT_URI, true,
            object : ContentObserver(Handler(Looper.getMainLooper())) {
                override fun onChange(selfChange: Boolean) {
                    _revision.value++
                }
            },
        )
    }

    fun setShown(id: Long, shown: Boolean) {
        hidden = if (shown) hidden - id else hidden + id
        prefs.edit().putStringSet(HIDDEN, hidden.map { it.toString() }.toSet()).apply()
        _revision.value++
    }

    suspend fun choices(): List<Choice> = withContext(Dispatchers.IO) {
        if (!hasAccess) return@withContext emptyList()
        val columns = arrayOf(
            CalendarContract.Calendars._ID, CalendarContract.Calendars.CALENDAR_DISPLAY_NAME, CalendarContract.Calendars.ACCOUNT_NAME,
            CalendarContract.Calendars.CALENDAR_COLOR, CalendarContract.Calendars.OWNER_ACCOUNT, CalendarContract.Calendars.ACCOUNT_TYPE,
        )
        val out = mutableListOf<Choice>()
        runCatching {
            context.contentResolver.query(CalendarContract.Calendars.CONTENT_URI, columns, "${CalendarContract.Calendars.VISIBLE} = 1", null, null)?.use { cursor ->
                while (cursor.moveToNext()) {
                    val id = cursor.getLong(0)
                    val owner = cursor.getString(4).orEmpty()
                    val local = cursor.getString(5) == CalendarContract.ACCOUNT_TYPE_LOCAL
                    out += Choice(
                        id = id, title = cursor.getString(1).orEmpty(), account = if (local) "" else cursor.getString(2).orEmpty(),
                        color = cursor.getInt(3), isShown = id !in hidden, isExtra = owner.contains("#holiday") || owner.contains("#contacts"),
                    )
                }
            }
        }
        out.sortedWith(compareBy({ if (it.isExtra) 1 else 0 }, { it.account }, { it.title }))
    }

    /** One day's events from the chosen calendars: those with hours for the timeline, all-day ones for above it. */
    suspend fun day(date: LocalDate): Day = withContext(Dispatchers.IO) {
        if (!isShowing) return@withContext Day()
        val zone = ZoneId.systemDefault()
        val begin = toInstant(date, 0, zone).toEpochMilli()
        val end = toInstant(date.plusDays(1), 0, zone).toEpochMilli()
        val uri = CalendarContract.Instances.CONTENT_URI.buildUpon().also {
            // All-day events are stored in UTC midnights, so the window is widened by a day each way and trimmed below.
            ContentUris.appendId(it, begin - DAY_MS)
            ContentUris.appendId(it, end + DAY_MS)
        }.build()
        val columns = arrayOf(
            CalendarContract.Instances.EVENT_ID, CalendarContract.Instances.TITLE, CalendarContract.Instances.BEGIN, CalendarContract.Instances.END,
            CalendarContract.Instances.ALL_DAY, CalendarContract.Instances.CALENDAR_ID, CalendarContract.Instances.CALENDAR_DISPLAY_NAME,
            CalendarContract.Instances.DISPLAY_COLOR, CalendarContract.Instances.CALENDAR_ACCESS_LEVEL,
        )
        val busy = context.getString(R.string.busy_event)
        val timed = mutableListOf<CalendarBlock>()
        val allDay = mutableListOf<CalendarAllDay>()
        val birthdays = choices().filter { it.isExtra && it.title.contains("irth", ignoreCase = true) }.map { it.id }.toSet()
        runCatching {
            context.contentResolver.query(uri, columns, "${CalendarContract.Instances.VISIBLE} = 1", null, null)?.use { cursor ->
                while (cursor.moveToNext()) {
                    val calendar = cursor.getLong(5)
                    if (calendar in hidden) continue
                    val id = cursor.getLong(0).toString() + "@" + cursor.getLong(2)
                    val title = cursor.getString(1)?.takeIf { it.isNotBlank() } ?: busy
                    val name = cursor.getString(6).orEmpty()
                    val color = cursor.getInt(7)
                    val isAllDay = cursor.getInt(4) == 1
                    var start = Instant.ofEpochMilli(cursor.getLong(2))
                    var finish = Instant.ofEpochMilli(cursor.getLong(3))
                    if (isAllDay) {
                        start = toInstant(start.atZone(ZoneOffset.UTC).toLocalDate(), 0, zone)
                        finish = toInstant(finish.atZone(ZoneOffset.UTC).toLocalDate(), 0, zone)
                    }
                    calendarBlock(id, title, name, color, start, finish, isAllDay, date, zone)?.let { timed += it }
                        ?: calendarAllDay(id, title, name, color, start, finish, isAllDay, calendar in birthdays, date, zone)?.let { allDay += it }
                }
            }
        }
        Day(
            timed.sortedWith(compareBy({ it.startMinute }, { it.title })),
            allDay.sortedWith(compareBy({ if (it.isBirthday) 0 else 1 }, { it.title })),
        )
    }

    private companion object {
        const val ENABLED = "enabled"
        const val HIDDEN = "hidden"
        const val DAY_MS = 86_400_000L
    }
}
