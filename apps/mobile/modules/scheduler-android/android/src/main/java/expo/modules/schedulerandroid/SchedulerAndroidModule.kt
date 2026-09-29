package expo.modules.schedulerandroid

import android.app.AlarmManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.schedulerandroid.timer.OngoingTimer
import expo.modules.schedulerandroid.widgets.WidgetClock
import expo.modules.schedulerandroid.widgets.WidgetStore

class SchedulerAndroidModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("SchedulerAndroid")

    Function("setWidgetTimeline") { kind: String, timelineJson: String ->
      WidgetStore.save(context, kind, timelineJson)
      WidgetClock.refresh(context)
    }

    Function("showOngoingTimer") { slot: String, propsJson: String? ->
      OngoingTimer.show(context, slot, propsJson)
    }

    Function("canScheduleExactAlarms") {
      Build.VERSION.SDK_INT < Build.VERSION_CODES.S ||
        context.getSystemService(AlarmManager::class.java)?.canScheduleExactAlarms() == true
    }

    Function("openExactAlarmSettings") {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        val intent = Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:${context.packageName}"))
          .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
      }
    }
  }
}
