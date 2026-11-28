@file:Suppress("EnumEntryName")

package com.josh.syncday.core.domain

import kotlinx.serialization.Serializable

@Serializable
enum class ReminderAnchor { start, end }

@Serializable
data class Reminder(
    override val id: String,
    val ruleId: String,
    val anchor: ReminderAnchor = ReminderAnchor.start,
    val offsetMin: Int,
    val enabled: Boolean = true,
    override val createdAt: Timestamp,
    override val updatedAt: Timestamp,
    override val deletedAt: Timestamp? = null,
) : SyncRow

val reminderOffsetPresets = listOf(0, -5, -10, -15, -30, -60)

@Serializable
data class DefaultReminder(val anchor: ReminderAnchor = ReminderAnchor.start, val offsetMin: Int)
