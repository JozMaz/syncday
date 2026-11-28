package com.josh.syncday.widgets

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.glance.appwidget.GlanceAppWidgetManager
import androidx.glance.appwidget.state.updateAppWidgetState
import com.josh.syncday.app.AppContainer
import kotlinx.coroutines.FlowPreview
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.debounce
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.map
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.launch

/**
 * Redraws the widgets whenever what they show moves: a local or synced
 * change, signing in or out, a new day. Widgets cannot keep time, so an alarm
 * wakes them at the next block's edge, and every few minutes while one runs.
 */
class WidgetUpdater(private val container: AppContainer) {
    private val context: Context = container.app
    private val alarms = context.getSystemService(AlarmManager::class.java)

    @OptIn(FlowPreview::class)
    fun start() {
        val inputs = listOf(
            container.queries.schedule, container.queries.habits, container.queries.habitLogs, container.session.account,
            container.clock.moment.map { it.date }.distinctUntilChanged(),
        )
        combine(inputs) { }.debounce(1_500).onEach { refresh() }.launchIn(container.scope)
        container.scope.launch { publishPreviews() }
    }

    /** Android 15 draws widget-picker pictures from the widgets themselves; sent once per version, as the system rate-limits it. */
    private suspend fun publishPreviews() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.VANILLA_ICE_CREAM) return
        val prefs = context.getSharedPreferences("widgets", Context.MODE_PRIVATE)
        val version = com.josh.syncday.BuildConfig.VERSION_CODE
        if (prefs.getInt(PREVIEWS, 0) == version) return
        val manager = GlanceAppWidgetManager(context)
        val results = listOf(NowWidgetReceiver::class, HabitsWidgetReceiver::class).map { runCatching { manager.setWidgetPreviews(it) }.getOrNull() }
        if (results.all { it == GlanceAppWidgetManager.SET_WIDGET_PREVIEWS_RESULT_SUCCESS }) prefs.edit().putInt(PREVIEWS, version).apply()
    }

    suspend fun refresh() {
        val manager = GlanceAppWidgetManager(context)
        val hasNow = manager.getGlanceIds(NowWidget::class.java).isNotEmpty()
        val hasHabits = manager.getGlanceIds(HabitsWidget::class.java).isNotEmpty()
        if (hasNow) bump(manager, NowWidget())
        if (hasHabits) bump(manager, HabitsWidget())
        scheduleNext(if (hasNow) dayEntry(context) else null, hasNow || hasHabits)
    }

    private suspend fun bump(manager: GlanceAppWidgetManager, widget: androidx.glance.appwidget.GlanceAppWidget) {
        val stamp = System.currentTimeMillis()
        manager.getGlanceIds(widget::class.java).forEach { id ->
            updateAppWidgetState(context, id) { it[WIDGET_VERSION] = stamp }
            widget.update(context, id)
        }
    }

    private fun scheduleNext(entry: DayEntry?, any: Boolean) {
        val intent = PendingIntent.getBroadcast(context, REQUEST, Intent(context, WidgetRefreshReceiver::class.java), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        alarms.cancel(intent)
        if (!any) return
        val now = System.currentTimeMillis()
        val edge = entry?.nextChange
        // The progress bar of a running block creeps on; an edge must land on time.
        val creep = if (entry?.current != null) now + RUNNING_MS else now + IDLE_MS
        if (edge != null && edge <= creep) {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms()) alarms.setExactAndAllowWhileIdle(AlarmManager.RTC, edge, intent)
            else alarms.setWindow(AlarmManager.RTC, edge, 60_000, intent)
        } else {
            alarms.setAndAllowWhileIdle(AlarmManager.RTC, creep, intent)
        }
    }

    private companion object {
        const val REQUEST = 7_000
        const val RUNNING_MS = 10 * 60_000L
        const val IDLE_MS = 60 * 60_000L
        const val PREVIEWS = "previews"
    }
}

/** Wakes the widgets at a block's edge, then sets the next wake. */
class WidgetRefreshReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val done = goAsync()
        val container = context.container
        container.scope.launch {
            try {
                container.widgets.refresh()
            } finally {
                done.finish()
            }
        }
    }
}

/** Bumped on every redraw so a widget whose session is still open loads its data again. */
val WIDGET_VERSION = androidx.datastore.preferences.core.longPreferencesKey("version")
