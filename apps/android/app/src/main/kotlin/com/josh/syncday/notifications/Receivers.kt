package com.josh.syncday.notifications

import android.Manifest
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.josh.syncday.MainActivity
import com.josh.syncday.R
import com.josh.syncday.SyncdayApplication
import com.josh.syncday.app.AppContainer
import com.josh.syncday.app.Links
import com.josh.syncday.core.habits.HABIT_LOG_ACTION
import com.josh.syncday.core.notifications.NotificationKind
import com.josh.syncday.core.planning.CARRY_ACTION
import com.josh.syncday.core.time.minuteOfDay
import com.josh.syncday.core.time.today
import com.josh.syncday.core.timeline.Moment
import com.josh.syncday.data.db.Tables
import kotlinx.coroutines.launch
import java.time.LocalDate

private val Context.container: AppContainer get() = (applicationContext as SyncdayApplication).container

/** Runs suspending work from a receiver, keeping the process alive until it is done. */
private fun BroadcastReceiver.work(context: Context, block: suspend AppContainer.() -> Unit) {
    val done = goAsync()
    val container = context.container
    container.scope.launch {
        try {
            container.block()
        } finally {
            done.finish()
        }
    }
}

/** Shows a notification when its alarm goes off, then rolls the plan forward. */
class AlarmReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val payload = Payload.read(intent.extras) ?: return
        show(context, payload)
        work(context) {
            if (payload.kind == NotificationKind.focus) live.refreshFocus()
            notifications.replan()
        }
    }

    private fun show(context: Context, payload: Payload) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED
        ) return
        Channels.create(context)
        val builder = NotificationCompat.Builder(context, Channels.of(payload.kind))
            .setSmallIcon(R.drawable.ic_notification)
            .setColor(BRAND)
            .setContentTitle(payload.title)
            .setContentText(payload.body.lineSequence().firstOrNull())
            .setStyle(NotificationCompat.BigTextStyle().bigText(payload.body))
            .setCategory(if (payload.kind == NotificationKind.event) NotificationCompat.CATEGORY_EVENT else NotificationCompat.CATEGORY_REMINDER)
            .setGroup(payload.kind.name)
            .setAutoCancel(true)
            .setContentIntent(open(context, payload))
        val label = payload.actionLabel
        if (payload.action != null && label != null) {
            val action = NotificationCompat.Action.Builder(0, label, act(context, payload))
                // Logging changes the account's data, so a locked phone asks first, as on iPhone.
                .setAuthenticationRequired(true)
                .build()
            builder.addAction(action)
        }
        NotificationManagerCompat.from(context).notify(payload.tag, ID, builder.build())
    }

    private fun open(context: Context, payload: Payload): PendingIntent {
        val intent = Intent(context, MainActivity::class.java)
            .setFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        when (payload.kind) {
            NotificationKind.event -> intent.putExtra(Links.KIND, "event")
                .putExtra(Links.RULE, payload.data["ruleId"])
                .putExtra(Links.DATE, payload.data["date"])
            NotificationKind.focus -> intent.putExtra(Links.KIND, "focus")
            NotificationKind.habit, NotificationKind.digest, NotificationKind.nudge -> intent.putExtra(Links.KIND, "today")
        }
        return PendingIntent.getActivity(context, payload.tag.hashCode(), intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    private fun act(context: Context, payload: Payload): PendingIntent {
        val intent = Intent(context, ActionReceiver::class.java).putExtras(intentExtras(payload))
        return PendingIntent.getBroadcast(context, payload.tag.hashCode() + 1, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    private fun intentExtras(payload: Payload) = android.os.Bundle().apply {
        putString(ActionReceiver.ACTION, payload.action)
        putString(ActionReceiver.TAG, payload.tag)
        payload.data.forEach { (key, value) -> putString(key, value) }
    }

    companion object {
        const val ID = 1
        private const val BRAND = 0xFF0A72F0.toInt()
    }
}

/** A notification's button: log a habit's amount, or move the day's leftovers to tomorrow. */
class ActionReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.getStringExtra(ACTION) ?: return
        intent.getStringExtra(TAG)?.let { NotificationManagerCompat.from(context).cancel(it, AlarmReceiver.ID) }
        work(context) {
            val now = Moment(today(), minuteOfDay())
            when (action) {
                HABIT_LOG_ACTION -> {
                    val habit = intent.getStringExtra("habitId")?.let { store.get(Tables.habits, it) } ?: return@work
                    val amount = intent.getStringExtra("amount")?.toIntOrNull() ?: habit.step
                    habits.log(habit, now.date, now.minute, amount)
                }
                CARRY_ACTION -> {
                    val date = intent.getStringExtra("date")?.let { runCatching { LocalDate.parse(it) }.getOrNull() } ?: return@work
                    planning.carryOver(date, date.plusDays(1), now)
                }
            }
            SyncWork.enqueue(app)
            notifications.replan()
        }
    }

    companion object {
        const val ACTION = "action"
        const val TAG = "tag"
    }
}

/** After a restart, an update or a change of clock, the alarms are set again. */
class RescheduleReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        work(context) {
            notifications.replan(force = true)
            widgets.refresh()
        }
    }
}
