package com.josh.syncday.app

import android.content.Context
import com.josh.syncday.core.planning.EmptyDayNudge
import com.josh.syncday.data.db.wireJson
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.Serializable

/**
 * The morning nudge on a day with nothing planned: as the admin last set it,
 * and whether this phone wants it. Until the server has answered once, there
 * is none; offline, the last one known stays.
 */
class Nudges(private val container: AppContainer) {
    private val prefs = container.app.getSharedPreferences("nudge", Context.MODE_PRIVATE)
    private val _config = MutableStateFlow(prefs.getString(CONFIG, null)?.let { runCatching { wireJson.decodeFromString(EmptyDayNudge.serializer(), it) }.getOrNull() })
    val config: StateFlow<EmptyDayNudge?> = _config.asStateFlow()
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
        val latest = runCatching { container.api.get("/v1/config", AppConfig.serializer()).emptyDayNudge }.getOrNull() ?: return
        if (latest == _config.value) return
        prefs.edit().putString(CONFIG, wireJson.encodeToString(EmptyDayNudge.serializer(), latest)).apply()
        _config.value = latest
    }

    @Serializable
    private data class AppConfig(val emptyDayNudge: EmptyDayNudge)

    private companion object {
        const val CONFIG = "config"
        const val OFF = "off"
    }
}
