package com.josh.syncday.app

import android.content.Context
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/** Small per-phone choices that are not synced: the Today scope, which announcement was dismissed. */
class Prefs(context: Context) {
    private val prefs = context.getSharedPreferences("prefs", Context.MODE_PRIVATE)
    private val _scope = MutableStateFlow(prefs.getString(SCOPE, null))
    val scope: StateFlow<String?> = _scope.asStateFlow()
    private val _notesSeenUntil = MutableStateFlow(prefs.getString(NOTES_SEEN, "") ?: "")
    val notesSeenUntil: StateFlow<String> = _notesSeenUntil.asStateFlow()

    fun setScope(raw: String) {
        prefs.edit().putString(SCOPE, raw).apply()
        _scope.value = raw
    }

    /** The day whose leftovers the person said not now to. */
    private val _rolloverDismissed = MutableStateFlow(prefs.getString(ROLLOVER, "") ?: "")
    val rolloverDismissed: StateFlow<String> = _rolloverDismissed.asStateFlow()

    fun dismissRollover(day: String) {
        prefs.edit().putString(ROLLOVER, day).apply()
        _rolloverDismissed.value = day
    }

    fun setNotesSeenUntil(stamp: String) {
        prefs.edit().putString(NOTES_SEEN, stamp).apply()
        _notesSeenUntil.value = stamp
    }

    /** The focus session under way, kept so it survives the app being closed. */
    private val _focus = MutableStateFlow(prefs.getString(FOCUS, null)?.let { runCatching { com.josh.syncday.data.db.wireJson.decodeFromString<RunningFocus>(it) }.getOrNull() })
    val focus: StateFlow<RunningFocus?> = _focus.asStateFlow()

    fun setFocus(value: RunningFocus?) {
        prefs.edit().apply { if (value == null) remove(FOCUS) else putString(FOCUS, com.josh.syncday.data.db.wireJson.encodeToString(RunningFocus.serializer(), value)) }.apply()
        _focus.value = value
    }

    fun clear() {
        prefs.edit().clear().apply()
        _scope.value = null
        _notesSeenUntil.value = ""
        _focus.value = null
        _rolloverDismissed.value = ""
    }

    private companion object {
        const val SCOPE = "today.scope"
        const val NOTES_SEEN = "notes.seenUntil"
        const val FOCUS = "focus.session"
        const val ROLLOVER = "rollover.dismissed"
    }
}

/** A focus session with what it is for, as the timer and the record of it need. */
@kotlinx.serialization.Serializable
data class RunningFocus(
    val state: com.josh.syncday.core.focus.FocusState,
    val ruleId: String? = null,
    val activityId: String? = null,
    val title: String? = null,
)
