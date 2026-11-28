package com.josh.syncday.ui.settings

import android.Manifest
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.ui.components.SectionLabel
import com.josh.syncday.ui.main.Nav
import com.josh.syncday.ui.theme.Syncday

/** Events from the phone's calendars in Today: off unless turned on, and the calendars that show are chosen one by one. */
@Composable
fun CalendarSection(container: AppContainer, nav: Nav) {
    val context = LocalContext.current
    val feed = container.calendar
    val on by feed.isOn.collectAsState()
    val revision by feed.revision.collectAsState()
    var blocked by remember { mutableStateOf(false) }
    val choices by produceState(emptyList<com.josh.syncday.calendar.CalendarFeed.Choice>(), revision, on) { value = feed.choices() }
    val launcher = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
        if (granted) feed.setOn(true) else blocked = true
    }

    Column {
        SectionLabel(stringResource(R.string.calendar_title))
        RowGroup {
            SwitchRow(stringResource(R.string.show_calendar_events), on && feed.hasAccess) { next ->
                when {
                    !next -> feed.setOn(false)
                    feed.hasAccess -> feed.setOn(true)
                    else -> launcher.launch(Manifest.permission.READ_CALENDAR)
                }
            }
            if (on && feed.hasAccess) {
                LinkRow(
                    stringResource(R.string.calendars_title), icon = Icons.Rounded.CalendarMonth,
                    value = stringResource(R.string.count_of, choices.count { it.isShown }, choices.size), onClick = { nav.calendars() },
                )
            }
        }
        Text(
            stringResource(R.string.calendar_footer), style = MaterialTheme.typography.bodySmall, color = Syncday.colors.neutrals.textSecondary,
            modifier = Modifier.padding(horizontal = 4.dp, vertical = 6.dp),
        )
    }
    if (blocked) AlertDialog(
        onDismissRequest = { blocked = false },
        title = { Text(stringResource(R.string.calendar_title)) },
        text = { Text(stringResource(R.string.calendar_blocked)) },
        confirmButton = {
            TextButton(onClick = {
                blocked = false
                context.startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", context.packageName, null)))
            }) { Text(stringResource(R.string.open_settings)) }
        },
        dismissButton = { TextButton(onClick = { blocked = false }) { Text(stringResource(R.string.cancel)) } },
    )
}
