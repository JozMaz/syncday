package com.josh.syncday.ui.groups

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TextField
import androidx.compose.material3.TextFieldDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.core.auth.TextLimit
import com.josh.syncday.core.groups.GroupNote
import com.josh.syncday.data.query.Directory
import com.josh.syncday.ui.components.Section
import com.josh.syncday.ui.theme.Syncday
import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.time.format.FormatStyle

/**
 * Announcements to everyone in the group. Posting is a Pro group feature for
 * whoever may add events; without either, the section only shows what is there.
 */
@Composable
fun GroupNotesSection(notes: List<GroupNote>, canPost: Boolean, directory: Directory, onPost: (String) -> Unit) {
    if (!canPost && notes.isEmpty()) return
    Section(stringResource(R.string.announcements), footer = if (canPost) stringResource(R.string.announce_hint) else null) {
        notes.forEach { note ->
            Column(verticalArrangement = Arrangement.spacedBy(2.dp)) {
                Text(note.text, style = MaterialTheme.typography.bodyLarge)
                Text(byline(note, directory), style = MaterialTheme.typography.labelMedium, color = Syncday.colors.neutrals.textTertiary)
            }
        }
        if (canPost) Composer(onPost)
    }
}

@Composable
private fun Composer(onPost: (String) -> Unit) {
    val haptics = LocalHapticFeedback.current
    var draft by remember { mutableStateOf("") }
    val text = draft.trim()
    Row(verticalAlignment = Alignment.Bottom) {
        TextField(
            draft, { draft = it.take(TextLimit.NOTE_TEXT) }, maxLines = 5, modifier = Modifier.weight(1f),
            placeholder = { Text(stringResource(R.string.write_to_group), color = Syncday.colors.neutrals.textTertiary) },
            colors = TextFieldDefaults.colors(
                focusedContainerColor = Color.Transparent, unfocusedContainerColor = Color.Transparent,
                focusedIndicatorColor = Color.Transparent, unfocusedIndicatorColor = Color.Transparent,
            ),
        )
        TextButton(onClick = { draft = ""; haptics.performHapticFeedback(HapticFeedbackType.Confirm); onPost(text) }, enabled = text.isNotEmpty()) {
            Text(stringResource(R.string.post))
        }
    }
}

private val shortDay = DateTimeFormatter.ofLocalizedDate(FormatStyle.MEDIUM)

private fun byline(note: GroupNote, directory: Directory): String {
    val day = runCatching { Instant.parse(note.createdAt).atZone(ZoneId.systemDefault()).format(DateTimeFormatter.ofPattern("d MMM")) }.getOrDefault("")
    return listOfNotNull(directory.name(note.authorId), day.ifEmpty { null }).joinToString(" · ")
}
