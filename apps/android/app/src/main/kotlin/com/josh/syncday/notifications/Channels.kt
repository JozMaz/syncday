package com.josh.syncday.notifications

import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.Context
import com.josh.syncday.R
import com.josh.syncday.core.notifications.NotificationKind

/** One channel per kind, so a person can silence habit nudges and keep event reminders. */
object Channels {
    fun of(kind: NotificationKind): String = kind.name

    fun create(context: Context) {
        val manager = context.getSystemService(NotificationManager::class.java)
        val channels = listOf(
            channel(context, NotificationKind.event, R.string.channel_events, R.string.channel_events_hint, NotificationManager.IMPORTANCE_HIGH),
            channel(context, NotificationKind.habit, R.string.channel_habits, R.string.channel_habits_hint, NotificationManager.IMPORTANCE_DEFAULT),
            channel(context, NotificationKind.digest, R.string.channel_digest, R.string.channel_digest_hint, NotificationManager.IMPORTANCE_DEFAULT),
            channel(context, NotificationKind.focus, R.string.channel_focus, R.string.channel_focus_hint, NotificationManager.IMPORTANCE_HIGH),
            channel(context, NotificationKind.nudge, R.string.morning_nudge, R.string.channel_nudge_hint, NotificationManager.IMPORTANCE_DEFAULT),
        )
        manager.createNotificationChannels(channels)
    }

    private fun channel(context: Context, kind: NotificationKind, name: Int, hint: Int, importance: Int) =
        NotificationChannel(of(kind), context.getString(name), importance).apply { description = context.getString(hint) }
}
