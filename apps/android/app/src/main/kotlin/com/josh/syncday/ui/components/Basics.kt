package com.josh.syncday.ui.components

import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.WorkspacePremium
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.josh.syncday.R
import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.ui.theme.Syncday
import com.josh.syncday.ui.theme.symbolIcon

/** An activity's or habit's icon on its own soft colour, the way every list shows them. */
@Composable
fun SymbolTile(symbol: String?, color: ColorKey, size: Dp = 36.dp, modifier: Modifier = Modifier) {
    val ramp = Syncday.colors.ramp(color)
    Box(
        modifier.size(size).clip(RoundedCornerShape(size * 0.29f)).background(ramp.soft),
        contentAlignment = Alignment.Center,
    ) {
        Icon(symbolIcon(symbol), contentDescription = null, tint = ramp.text, modifier = Modifier.size(size * 0.56f))
    }
}

/** A person as their picture, or a coloured circle with their initials until it loads or when there is none. */
@Composable
fun PersonAvatar(initials: String, color: ColorKey, size: Dp = 28.dp, modifier: Modifier = Modifier, imageUrl: String? = null) {
    val ramp = Syncday.colors.ramp(color)
    val context = androidx.compose.ui.platform.LocalContext.current
    val image by androidx.compose.runtime.produceState(imageUrl?.let(com.josh.syncday.ui.avatar.AvatarImages::cached), imageUrl) {
        value = imageUrl?.let { com.josh.syncday.ui.avatar.AvatarImages.load(context, it) }
    }
    Box(modifier.size(size).clip(CircleShape).background(ramp.soft), contentAlignment = Alignment.Center) {
        val picture = image
        if (picture != null) {
            androidx.compose.foundation.Image(picture, null, Modifier.size(size), contentScale = androidx.compose.ui.layout.ContentScale.Crop)
        } else {
            Text(
                initials.take(2),
                color = ramp.text,
                fontSize = (size.value * 0.38f).sp,
                fontWeight = FontWeight.SemiBold,
                maxLines = 1,
            )
        }
    }
}

/** A small round dot in a group's colour. */
@Composable
fun GroupDot(color: ColorKey, size: Dp = 8.dp) {
    Box(Modifier.size(size).clip(CircleShape).background(Syncday.colors.ramp(color).base))
}

/** A Syncday card: the raised surface the Now card, banners and forms sit on. */
@Composable
fun SyncdayCard(
    modifier: Modifier = Modifier,
    shape: Shape = RoundedCornerShape(26.dp),
    color: Color = MaterialTheme.colorScheme.surfaceContainerLowest,
    padding: PaddingValues = PaddingValues(16.dp),
    content: @Composable () -> Unit,
) {
    Surface(modifier = modifier, shape = shape, color = color, tonalElevation = 0.dp, shadowElevation = 0.dp) {
        Box(Modifier.padding(padding)) { content() }
    }
}

/** The small caps heading above a group of rows. */
@Composable
fun SectionLabel(text: String, modifier: Modifier = Modifier) {
    Text(
        text.uppercase(),
        modifier = modifier.padding(start = 16.dp, end = 16.dp, top = 20.dp, bottom = 8.dp),
        style = MaterialTheme.typography.labelMedium,
        color = Syncday.colors.neutrals.textTertiary,
        letterSpacing = 0.6.sp,
    )
}

@Composable
fun ProBadge(modifier: Modifier = Modifier) {
    val accent = Syncday.colors.accent
    Row(
        modifier.clip(CircleShape).background(accent.soft).padding(horizontal = 7.dp, vertical = 2.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(3.dp),
    ) {
        Icon(Icons.Rounded.WorkspacePremium, null, tint = accent.text, modifier = Modifier.size(12.dp))
        Text(stringResource(R.string.pro), color = accent.text, fontSize = 11.sp, fontWeight = FontWeight.Bold)
    }
}

/** A capsule progress bar. */
@Composable
fun ProgressBar(progress: Float, color: Color, track: Color, height: Dp = 6.dp, modifier: Modifier = Modifier) {
    Box(modifier.fillMaxWidth().height(height).clip(CircleShape).background(track)) {
        Box(Modifier.fillMaxWidth(progress.coerceIn(0f, 1f)).height(height).clip(CircleShape).background(color))
    }
}

/** A gently pulsing dot, for what is happening now. */
@Composable
fun PulsingDot(color: Color, size: Dp = 8.dp) {
    val pulse by rememberInfiniteTransition(label = "pulse").animateFloat(
        initialValue = 1f, targetValue = 0.35f,
        animationSpec = infiniteRepeatable(tween(900), RepeatMode.Reverse), label = "alpha",
    )
    Box(Modifier.size(size).alpha(pulse).clip(CircleShape).background(color))
}

/** A row with a label on the left and a value or control on the right. */
@Composable
fun LabeledRow(label: String, modifier: Modifier = Modifier, trailing: @Composable () -> Unit) {
    Row(modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 12.dp), verticalAlignment = Alignment.CenterVertically) {
        Text(label, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
        Spacer(Modifier.width(12.dp))
        trailing()
    }
}

/** An outlined capsule: soft when idle, filled when chosen. */
@Composable
fun Capsule(text: String, selected: Boolean, color: ColorKey? = null, modifier: Modifier = Modifier, leading: (@Composable () -> Unit)? = null) {
    val ramp = color?.let { Syncday.colors.ramp(it) } ?: Syncday.colors.accent
    val n = Syncday.colors.neutrals
    Row(
        modifier
            .clip(CircleShape)
            .background(if (selected) ramp.base else n.surface)
            .border(1.dp, if (selected) ramp.base else n.separator, CircleShape)
            .padding(horizontal = 12.dp, vertical = 7.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(6.dp),
    ) {
        leading?.invoke()
        Text(text, color = if (selected) ramp.onBase else n.text, style = MaterialTheme.typography.labelLarge, maxLines = 1)
    }
}

/** An empty screen's message: a large icon, a title and a line under it. */
@Composable
fun EmptyState(title: String, body: String, modifier: Modifier = Modifier, icon: @Composable () -> Unit) {
    Column(modifier.fillMaxWidth().padding(32.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
        icon()
        Text(title, style = MaterialTheme.typography.titleMedium, color = Syncday.colors.neutrals.text)
        Text(body, style = MaterialTheme.typography.bodyMedium, color = Syncday.colors.neutrals.textSecondary, textAlign = androidx.compose.ui.text.style.TextAlign.Center)
    }
}

/** Syncday's icon as the app draws it on its own screens: the white mark on the blue tile. */
@Composable
fun AppLogo(size: Dp = 88.dp, modifier: Modifier = Modifier) {
    Box(
        modifier
            .size(size)
            .shadow(12.dp, RoundedCornerShape(size * 0.23f), ambientColor = Color(0xFF0A72F0), spotColor = Color(0xFF0A72F0))
            .clip(RoundedCornerShape(size * 0.23f))
            .background(androidx.compose.ui.graphics.Brush.verticalGradient(listOf(Color(0xFF2A9BFF), Color(0xFF0A72F0)))),
        contentAlignment = Alignment.Center,
    ) {
        androidx.compose.foundation.Image(
            androidx.compose.ui.res.painterResource(R.drawable.ic_launcher_foreground), null,
            Modifier.size(size * 1.5f),
        )
    }
}
