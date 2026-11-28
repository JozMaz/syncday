package com.josh.syncday.ui.root

import android.Manifest
import android.content.pm.PackageManager
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.remember
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.platform.LocalContext
import androidx.core.content.ContextCompat

/**
 * Asks to show notifications, once, at a moment that explains itself: saving
 * an event with reminders or a habit with nudges. A launch-time prompt reads as spam.
 */
fun interface NotificationAsk {
    fun ask()
}

val LocalNotificationAsk = staticCompositionLocalOf { NotificationAsk { } }

@Composable
fun ProvideNotificationAsk(content: @Composable () -> Unit) {
    val context = LocalContext.current
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { }
    val ask = remember(context, launcher) {
        NotificationAsk {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return@NotificationAsk
            val granted = ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
            if (!granted) launcher.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
    }
    CompositionLocalProvider(LocalNotificationAsk provides ask, content = content)
}
