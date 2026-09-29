package expo.modules.schedulerandroid.widgets

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.glance.appwidget.updateAll
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

/** Redraws both widgets and arms one alarm for the next timeline boundary. */
object WidgetClock {
  fun refresh(context: Context) {
    val app = context.applicationContext
    CoroutineScope(Dispatchers.Default).launch {
      CurrentActivityWidget().updateAll(app)
      HabitsWidget().updateAll(app)
    }
    schedule(app)
  }

  private fun schedule(context: Context) {
    val alarms = context.getSystemService(AlarmManager::class.java) ?: return
    val tick = PendingIntent.getBroadcast(
      context,
      0,
      Intent(context, WidgetTickReceiver::class.java),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
    val at = WidgetStore.nextChange(context) ?: return alarms.cancel(tick)

    val exact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms()
    if (exact) alarms.setExactAndAllowWhileIdle(AlarmManager.RTC, at, tick)
    else alarms.setAndAllowWhileIdle(AlarmManager.RTC, at, tick)
  }
}

class WidgetTickReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    WidgetClock.refresh(context)
  }
}
