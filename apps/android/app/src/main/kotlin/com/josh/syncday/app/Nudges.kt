package com.josh.syncday.app

import android.content.Context
import com.josh.syncday.core.notifications.ReminderTemplates
import com.josh.syncday.core.planning.EmptyDayNudge
import com.josh.syncday.data.db.wireJson
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.Serializable

/**
 * What the admin set for every app: the morning nudge on a day with nothing
 * planned, and whether this phone wants it, and the wording of event
 * reminders. Until the server has answered once there is no nudge and the app
 * uses its own words; offline, the last known stays.
 */
class Nudges(private val container: AppContainer) {
    private val prefs = container.app.getSharedPreferences("nudge", Context.MODE_PRIVATE)
    private val _config = MutableStateFlow(prefs.getString(CONFIG, null)?.let { runCatching { wireJson.decodeFromString(EmptyDayNudge.serializer(), it) }.getOrNull() })
    val config: StateFlow<EmptyDayNudge?> = _config.asStateFlow()
    private val _texts = MutableStateFlow(prefs.getString(TEXTS, null)?.let { runCatching { wireJson.decodeFromString(ReminderTemplates.serializer(), it) }.getOrNull() })
    /** The admin's wording for event reminders, null when nothing was set. */
    val texts: StateFlow<ReminderTemplates?> = _texts.asStateFlow()
    private val _isOn = MutableStateFlow(!prefs.getBoolean(OFF, false))
    val isOn: StateFlow<Boolean> = _isOn.asStateFlow()

    /** What to plan from: nothing when it is turned off here or not known yet. */
    val active: EmptyDayNudge? get() = _config.value?.takeIf { _isOn.value }

    fun setOn(on: Boolean) {
        prefs.edit().putBoolean(OFF, !on).apply()
        _isOn.value = on
    }

    suspend fun update() {
        if (!container.session.isSignedIn) return
        val latest = runCatching { container.api.get("/v1/config", AppConfig.serializer()) }.getOrNull() ?: return
        if (latest.emptyDayNudge != _config.value) {
            prefs.edit().putString(CONFIG, wireJson.encodeToString(EmptyDayNudge.serializer(), latest.emptyDayNudge)).apply()
            _config.value = latest.emptyDayNudge
        }
        if (latest.eventReminder != _texts.value) {
            prefs.edit().apply {
                val texts = latest.eventReminder
                if (texts == null) remove(TEXTS) else putString(TEXTS, wireJson.encodeToString(ReminderTemplates.serializer(), texts))
            }.apply()
            _texts.value = latest.eventReminder
        }
    }

    /** `eventReminder` is missing from a server older than the feature. */
    @Serializable
    private data class AppConfig(val emptyDayNudge: EmptyDayNudge, val eventReminder: ReminderTemplates? = null)

    private companion object {
        const val CONFIG = "config"
        const val OFF = "off"
        const val TEXTS = "texts"
    }
}
