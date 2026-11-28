package com.josh.syncday.notifications

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.josh.syncday.MainActivity
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.app.Links
import com.josh.syncday.core.domain.markOf
import com.josh.syncday.core.focus.FocusPhase
import com.josh.syncday.core.focus.formatClock
import com.josh.syncday.core.plan.PremiumFeature
import com.josh.syncday.core.plan.isFeatureAllowed
import com.josh.syncday.core.time.formatRange
import com.josh.syncday.core.time.toInstant
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.onEach
import java.time.LocalDate
import java.time.ZoneId

/** What a pinned event needs to stay on screen after the card that pinned it is gone. */
data class PinnedEvent(val ruleId: String, val date: LocalDate, val title: String, val startMinute: Int, val endMinute: Int) {
    val id: String get() = "$ruleId|$date"
}

/**
 * Android's answer to Live Activities, a Pro feature as on iPhone: the event
 * pinned from the now card and the running focus timer, each an ongoing
 * notification counting down by itself. On Android 16 they are promoted to
 * live updates, with the countdown as a chip in the status bar.
 */
class LiveUpdates(private val container: AppContainer) {
    private val context: Context = container.app
    private val manager = NotificationManagerCompat.from(context)
    private val store = context.getSharedPreferences("live", Context.MODE_PRIVATE)
    private val _pinned = MutableStateFlow(store.getString(PINNED, null))

    /** The pinned occurrence as `ruleId|date`, or null. */
    val pinned: StateFlow<String?> = _pinned.asStateFlow()

    private val allowed: Boolean get() = container.session.account.value?.plan?.let { isFeatureAllowed(it, PremiumFeature.LiveActivity) } == true

    fun start() {
        createChannel(context)
        combine(container.prefs.focus, container.session.account) { _, _ -> }.onEach { refreshFocus() }.launchIn(container.scope)
        // Marking it done or skipped, here or on another device, or its end passing, takes the pinned event down.
        container.queries.schedule.onEach { data ->
            val id = _pinned.value ?: return@onEach
            val (ruleId, day) = id.split("|").takeIf { it.size == 2 } ?: return@onEach unpin()
            val date = runCatching { LocalDate.parse(day) }.getOrNull() ?: return@onEach unpin()
            if (data?.marks?.markOf(ruleId, date) != null || !allowed) unpin()
        }.launchIn(container.scope)
    }

    /** Pins the event, or takes it down when it is the one already pinned. */
    fun toggle(event: PinnedEvent) {
        if (_pinned.value == event.id) return unpin()
        val zone = ZoneId.systemDefault()
        val endsAt = toInstant(event.date, event.endMinute, zone).toEpochMilli()
        if (endsAt <= System.currentTimeMillis() || !canPost()) return
        val builder = base()
            .setContentTitle(event.title)
            .setContentText(context.getString(R.string.now_label) + " · " + formatRange(event.startMinute, event.endMinute))
            .setUsesChronometer(true)
            .setChronometerCountDown(true)
            .setWhen(endsAt)
            .setShowWhen(true)
            .setTimeoutAfter(endsAt - System.currentTimeMillis())
            .setCategory(NotificationCompat.CATEGORY_EVENT)
            .setContentIntent(open("event", event.ruleId, event.date.toString()))
        manager.notify(EVENT_TAG, ID, builder.build())
        store.edit().putString(PINNED, event.id).apply()
        _pinned.value = event.id
    }

    fun unpin() {
        manager.cancel(EVENT_TAG, ID)
        store.edit().remove(PINNED).apply()
        _pinned.value = null
    }

    /** Shows the focus timer as it stands now; nothing once it is over, paused past its end, or not on Pro. */
    fun refreshFocus() {
        val running = container.prefs.focus.value
        val now = System.currentTimeMillis()
        val state = running?.state?.advanced(now)
        if (state == null || state.isFinished(now) || !allowed || !canPost()) {
            manager.cancel(FOCUS_TAG, ID)
            return
        }
        val steps = state.config.steps
        val step = steps[state.step]
        val label = when {
            step.phase == FocusPhase.Break -> context.getString(R.string.short_break)
            step.phase == FocusPhase.LongBreak -> context.getString(R.string.long_break)
            state.config.isContinuous -> context.getString(R.string.no_breaks)
            else -> context.getString(R.string.round_of, step.round, state.config.rounds)
        }
        val builder = base()
            .setContentTitle(running.title ?: context.getString(R.string.focus))
            .setCategory(NotificationCompat.CATEGORY_STOPWATCH)
            .setContentIntent(open("focus"))
        if (state.isPaused) {
            builder.setContentText(context.getString(R.string.paused) + " · " + formatClock(state.remaining(now)) + " · " + label).setShowWhen(false)
        } else {
            builder.setContentText(label)
                .setUsesChronometer(true)
                .setChronometerCountDown(true)
                .setWhen(state.stepEndsAt)
                .setShowWhen(true)
            if (state.step == steps.size - 1) builder.setTimeoutAfter(state.stepEndsAt - now)
        }
        manager.notify(FOCUS_TAG, ID, builder.build())
    }

    /** Signing out takes both down with the account. */
    fun clear() {
        unpin()
        manager.cancel(FOCUS_TAG, ID)
    }

    private fun base() = NotificationCompat.Builder(context, CHANNEL)
        .setSmallIcon(R.drawable.ic_notification)
        .setColor(BRAND)
        .setOngoing(true)
        .setOnlyAlertOnce(true)
        .setSilent(true)
        .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
        .setRequestPromotedOngoing(true)

    private fun open(kind: String, ruleId: String? = null, date: String? = null): PendingIntent {
        val intent = Intent(context, MainActivity::class.java)
            .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            .putExtra(Links.KIND, kind)
        ruleId?.let { intent.putExtra(Links.RULE, it) }
        date?.let { intent.putExtra(Links.DATE, it) }
        return PendingIntent.getActivity(context, ("live:$kind").hashCode(), intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    private fun canPost() = Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
        ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

    companion object {
        private const val CHANNEL = "now"
        private const val EVENT_TAG = "live.event"
        private const val FOCUS_TAG = "live.focus"
        private const val ID = 2
        private const val PINNED = "pinned"
        private const val BRAND = 0xFF0A72F0.toInt()

        fun createChannel(context: Context) {
            val channel = NotificationChannel(CHANNEL, context.getString(R.string.channel_live), NotificationManager.IMPORTANCE_DEFAULT).apply { setSound(null, null); enableVibration(false) }
            channel.description = context.getString(R.string.channel_live_hint)
            channel.setShowBadge(false)
            context.getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
        }
    }
}
