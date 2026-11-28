package com.josh.syncday.core.domain

import com.josh.syncday.core.time.Minutes
import kotlinx.serialization.Serializable

/** The account's settings, one row, synced so every device looks and reminds the same. */
@Serializable
data class UserSettings(
    override val id: String,
    val themeMode: ThemeMode = ThemeMode.system,
    val accentLight: ColorKey = ColorKey.blue,
    val accentDark: ColorKey = ColorKey.indigo,
    /** 0 is Sunday. */
    val weekStart: Int = 1,
    val defaultReminders: List<DefaultReminder> = listOf(DefaultReminder(ReminderAnchor.start, -5)),
    val quietHoursEnabled: Boolean = false,
    val quietHoursFrom: Minutes = 1320,
    val quietHoursTo: Minutes = 480,
    /** Minute of the day for the morning briefing; null when off. */
    val briefingMinute: Minutes? = null,
    /** Minute of the day for the evening check-in; null when off. */
    val reviewMinute: Minutes? = null,
    val themeId: ThemeId = ThemeId.default,
    override val createdAt: Timestamp,
    override val updatedAt: Timestamp,
    override val deletedAt: Timestamp? = null,
) : SyncRow
