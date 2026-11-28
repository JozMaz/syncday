package com.josh.syncday.ui.components

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.josh.syncday.core.groups.initials
import com.josh.syncday.data.query.Directory

/** Up to two letters for someone in the viewer's groups, the viewer included. */
fun Directory.initialsOf(userId: String): String =
    if (isViewer(userId)) listOfNotNull(viewer?.firstName?.firstOrNull(), viewer?.lastName?.firstOrNull()).joinToString("").uppercase().ifEmpty { "?" }
    else profile(userId).initials

/** Where someone's picture lives, as a full URL, or null when they have none. */
fun Directory.avatarOf(userId: String?): String? {
    val path = if (isViewer(userId)) viewer?.avatarUrl else profile(userId)?.avatarUrl
    return avatarUrl(path)
}

/** An avatar path from the API as a full URL; the server gives `/v1/avatars/…`. */
fun avatarUrl(path: String?): String? = path?.takeIf { it.isNotEmpty() }?.let {
    if (it.startsWith("http")) it else com.josh.syncday.BuildConfig.API_URL.trimEnd('/') + it
}

/** Someone's face: their picture, or their initials on their colour. */
@Composable
fun MemberAvatar(directory: Directory, userId: String, size: Dp = 28.dp, modifier: Modifier = Modifier) =
    PersonAvatar(directory.initialsOf(userId), directory.colour(userId), size, modifier, directory.avatarOf(userId))
