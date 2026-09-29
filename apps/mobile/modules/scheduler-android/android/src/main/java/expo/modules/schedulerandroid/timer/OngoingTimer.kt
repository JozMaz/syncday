package expo.modules.schedulerandroid.timer

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import expo.modules.schedulerandroid.R
import org.json.JSONObject

/**
 * Android's counterpart to a Live Activity: an ongoing notification whose
 * chronometer counts down to the end on its own. From Android 16 it asks to be
 * promoted to a Live Update, which puts the countdown in the status bar.
 */
object OngoingTimer {
  private const val CHANNEL = "scheduler.timers"
  private val IDS = mapOf("focus" to 7101, "event" to 7102)

  fun show(context: Context, slot: String, propsJson: String?) {
    val id = IDS[slot] ?: return
    val manager = NotificationManagerCompat.from(context)
    if (propsJson == null) return manager.cancel(id)
    if (!manager.areNotificationsEnabled()) return

    ensureChannel(context)
    val props = JSONObject(propsJson)
    val endsAt = props.optLong("endsAt")
    val paused = props.optString("pausedLabel").takeIf { it.isNotEmpty() && it != "null" }

    val builder = NotificationCompat.Builder(context, CHANNEL)
      .setSmallIcon(R.drawable.scheduler_ic_timer)
      .setContentTitle(props.optString("title"))
      .setSubText(props.optString("label"))
      .setColor(toneOf(props))
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setSilent(true)
      .setCategory(NotificationCompat.CATEGORY_PROGRESS)
      .setContentIntent(openApp(context))
      .setRequestPromotedOngoing(true)

    if (paused != null) {
      builder.setContentText(paused).setShowWhen(false)
    } else {
      builder
        .setWhen(endsAt)
        .setShowWhen(true)
        .setUsesChronometer(true)
        .setChronometerCountDown(true)
        .setTimeoutAfter((endsAt - System.currentTimeMillis()).coerceAtLeast(1_000))
    }

    runCatching { manager.notify(id, builder.build()) }
  }

  private fun toneOf(props: JSONObject): Int =
    runCatching { android.graphics.Color.parseColor(props.optJSONObject("tone")?.optString("light")) }
      .getOrDefault(0xFF3B82F6.toInt())

  private fun openApp(context: Context): PendingIntent? {
    val launch = context.packageManager.getLaunchIntentForPackage(context.packageName) ?: return null
    return PendingIntent.getActivity(context, 0, launch, PendingIntent.FLAG_IMMUTABLE)
  }

  private fun ensureChannel(context: Context) {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
    val manager = context.getSystemService(NotificationManager::class.java) ?: return
    if (manager.getNotificationChannel(CHANNEL) != null) return
    manager.createNotificationChannel(
      NotificationChannel(CHANNEL, context.getString(R.string.scheduler_timer_channel), NotificationManager.IMPORTANCE_LOW),
    )
  }
}
