package com.josh.syncday.ui.onboarding

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.core.content.ContextCompat
import com.josh.syncday.R
import com.josh.syncday.core.domain.AccountType
import com.josh.syncday.ui.components.SymbolTile
import com.josh.syncday.ui.theme.Syncday
import com.josh.syncday.ui.theme.symbolIcon

/** Whether Android still has to be asked before anything can show; below Android 13 it never does. */
fun needsNotificationAsk(context: Context): Boolean =
    Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU &&
        ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED

private val POINTS = listOf(
    "bell.fill" to R.string.notifications_step_reminder,
    "sun.max.fill" to R.string.notifications_step_nudge,
    "person.2.fill" to R.string.notifications_step_groups,
    "moon.fill" to R.string.notifications_step_settings,
)

/**
 * Explains notifications once and always goes on to Android's own prompt,
 * where the choice is made. Without it someone new, with nothing planned yet,
 * would never be asked, and the morning nudge meant for them could not reach
 * them. Either answer moves on; Settings has it later.
 */
@Composable
fun NotificationStep(type: AccountType, onDone: (granted: Boolean) -> Unit) {
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission(), onDone)
    val ramp = Syncday.colors.ramp(type.color)
    Column(Modifier.fillMaxWidth()) {
        Spacer(Modifier.height(32.dp))
        SymbolTile("bell.fill", type.color, size = 64.dp, modifier = Modifier.align(Alignment.CenterHorizontally))
        Spacer(Modifier.height(16.dp))
        Text(stringResource(R.string.notifications_step_title), style = MaterialTheme.typography.headlineMedium, modifier = Modifier.fillMaxWidth(), textAlign = TextAlign.Center)
        Spacer(Modifier.height(8.dp))
        Text(stringResource(R.string.notifications_step_body), color = Syncday.colors.neutrals.textSecondary, modifier = Modifier.fillMaxWidth(), textAlign = TextAlign.Center)
        Spacer(Modifier.height(24.dp))
        Surface(shape = RoundedCornerShape(22.dp), color = MaterialTheme.colorScheme.surfaceContainerLowest, modifier = Modifier.fillMaxWidth()) {
            Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
                POINTS.forEach { (symbol, text) ->
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(symbolIcon(symbol), null, tint = ramp.text, modifier = Modifier.size(22.dp))
                        Text(stringResource(text), style = MaterialTheme.typography.bodyMedium, modifier = Modifier.padding(start = 14.dp).weight(1f))
                    }
                }
            }
        }
        Spacer(Modifier.height(24.dp))
        Button(
            onClick = { launcher.launch(Manifest.permission.POST_NOTIFICATIONS) },
            modifier = Modifier.fillMaxWidth().height(52.dp),
            shape = MaterialTheme.shapes.small,
        ) { Text(stringResource(R.string.continue_)) }
    }
}
