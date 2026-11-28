package com.josh.syncday.ui.avatar

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CameraAlt
import androidx.compose.material.icons.rounded.EmojiEmotions
import androidx.compose.material.icons.rounded.PhotoLibrary
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.toArgb
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.data.api.Account
import com.josh.syncday.ui.components.PersonAvatar
import com.josh.syncday.ui.components.avatarUrl
import com.josh.syncday.ui.root.say
import com.josh.syncday.ui.theme.Syncday
import kotlinx.coroutines.launch

/**
 * The account's face, tapped to change it: a photo from the system picker or
 * an emoji on the person's colour. It uploads as soon as one is chosen, so a
 * failure shows next to the thing that failed.
 */
@Composable
fun AvatarPicker(container: AppContainer, account: Account, size: Dp = 96.dp, hint: String? = null) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val haptics = LocalHapticFeedback.current
    var menu by remember { mutableStateOf(false) }
    var emoji by remember { mutableStateOf(false) }
    var busy by remember { mutableStateOf(false) }
    var failure by remember { mutableStateOf<String?>(null) }
    val background = Syncday.colors.ramp(account.color).soft.toArgb()

    fun send(prepare: suspend () -> String?) {
        busy = true
        scope.launch {
            try {
                val jpeg = prepare() ?: throw IllegalStateException(context.getString(R.string.upload_failed))
                container.auth.uploadAvatar(jpeg)
                haptics.performHapticFeedback(HapticFeedbackType.Confirm)
            } catch (error: Exception) {
                failure = context.say(error)
            }
            busy = false
        }
    }

    val picker = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
        if (uri != null) send { preparePhoto(context, uri) }
    }
    val initials = listOfNotNull(account.firstName?.firstOrNull(), account.lastName?.firstOrNull()).joinToString("").uppercase().ifEmpty { "?" }

    Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
        Box {
            Surface(onClick = { menu = true }, enabled = !busy, shape = CircleShape) {
                Box(contentAlignment = Alignment.Center) {
                    PersonAvatar(initials, account.color, size, imageUrl = avatarUrl(account.avatarUrl))
                    if (busy) CircularProgressIndicator(Modifier.size(size * 0.4f))
                }
            }
            Box(
                Modifier.align(Alignment.BottomEnd).offset(x = 2.dp, y = 2.dp).size(30.dp).background(Syncday.colors.accent.base, CircleShape),
                contentAlignment = Alignment.Center,
            ) { Icon(Icons.Rounded.CameraAlt, stringResource(R.string.profile_picture), tint = Syncday.colors.accent.onBase, modifier = Modifier.size(16.dp)) }
            DropdownMenu(menu, { menu = false }) {
                DropdownMenuItem({ Text(stringResource(R.string.choose_photo)) }, {
                    menu = false
                    picker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                }, leadingIcon = { Icon(Icons.Rounded.PhotoLibrary, null) })
                DropdownMenuItem({ Text(stringResource(R.string.emoji_avatar)) }, { menu = false; emoji = true }, leadingIcon = { Icon(Icons.Rounded.EmojiEmotions, null) })
            }
        }
        hint?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = Syncday.colors.neutrals.textTertiary) }
    }

    if (emoji) EmojiDialog(onDismiss = { emoji = false }) { picked -> emoji = false; send { prepareEmoji(picked, background) } }
    failure?.let { message ->
        AlertDialog(
            onDismissRequest = { failure = null },
            title = { Text(stringResource(R.string.upload_failed)) },
            text = { Text(message) },
            confirmButton = { TextButton(onClick = { failure = null }) { Text(stringResource(R.string.ok)) } },
        )
    }
}

@Composable
private fun EmojiDialog(onDismiss: () -> Unit, onPick: (String) -> Unit) {
    var text by remember { mutableStateOf("") }
    val pick = text.trim()
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(stringResource(R.string.emoji_avatar)) },
        text = {
            OutlinedTextField(
                text, { text = it.takeLast(8) }, singleLine = true,
                placeholder = { Text(stringResource(R.string.type_emoji)) },
                textStyle = TextStyle(fontSize = 40.sp, textAlign = TextAlign.Center),
                keyboardOptions = KeyboardOptions.Default,
                modifier = Modifier.fillMaxWidth(),
            )
        },
        confirmButton = { TextButton(onClick = { onPick(pick) }, enabled = isEmoji(pick)) { Text(stringResource(R.string.use_emoji)) } },
        dismissButton = { TextButton(onClick = onDismiss) { Text(stringResource(R.string.cancel)) } },
    )
}
