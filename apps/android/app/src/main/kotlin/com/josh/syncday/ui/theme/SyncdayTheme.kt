package com.josh.syncday.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.core.domain.ThemeId
import com.josh.syncday.core.domain.ThemeMode

/** What Syncday's own components draw with, beyond Material's roles: every colour's ramp. */
@Immutable
data class SyncdayColors(
    val dark: Boolean,
    val neutrals: Neutrals,
    val accentKey: ColorKey,
    val accent: Ramp,
) {
    val danger: Color get() = ramp(ColorKey.red).base
    fun ramp(key: ColorKey): Ramp = ramp(key, dark)
}

val LocalSyncday = staticCompositionLocalOf<SyncdayColors> { error("SyncdayTheme is missing") }

object Syncday {
    val colors: SyncdayColors
        @Composable @ReadOnlyComposable get() = LocalSyncday.current
}

fun isDark(mode: ThemeMode, system: Boolean): Boolean = when (mode) {
    ThemeMode.system -> system
    ThemeMode.light -> false
    ThemeMode.dark -> true
}

private fun scheme(dark: Boolean, n: Neutrals, accent: Ramp, red: Ramp): ColorScheme {
    val base = if (dark) darkColorScheme() else lightColorScheme()
    return base.copy(
        primary = accent.base,
        onPrimary = accent.onBase,
        primaryContainer = accent.soft,
        onPrimaryContainer = accent.text,
        inversePrimary = accent.border,
        secondary = accent.text,
        onSecondary = accent.onBase,
        secondaryContainer = accent.soft,
        onSecondaryContainer = accent.text,
        tertiary = accent.base,
        onTertiary = accent.onBase,
        tertiaryContainer = accent.soft,
        onTertiaryContainer = accent.text,
        background = n.bg,
        onBackground = n.text,
        surface = n.bg,
        onSurface = n.text,
        surfaceVariant = n.surfaceSunken,
        onSurfaceVariant = n.textSecondary,
        surfaceTint = accent.base,
        inverseSurface = n.text,
        inverseOnSurface = n.bg,
        error = red.base,
        onError = Color.White,
        errorContainer = red.soft,
        onErrorContainer = red.text,
        outline = n.textTertiary,
        outlineVariant = n.separator,
        scrim = Color.Black,
        surfaceBright = n.bgElevated,
        surfaceDim = n.surfaceSunken,
        surfaceContainerLowest = n.surface,
        surfaceContainerLow = n.surface,
        surfaceContainer = n.bgElevated,
        surfaceContainerHigh = n.bgElevated,
        surfaceContainerHighest = n.surfaceSunken,
    )
}

private val shapes = Shapes(
    extraSmall = RoundedCornerShape(8.dp),
    small = RoundedCornerShape(12.dp),
    medium = RoundedCornerShape(18.dp),
    large = RoundedCornerShape(26.dp),
    extraLarge = RoundedCornerShape(32.dp),
)

private val typography = Typography().run {
    copy(
        displaySmall = displaySmall.copy(fontWeight = FontWeight.Bold),
        headlineLarge = headlineLarge.copy(fontWeight = FontWeight.Bold, letterSpacing = (-0.5).sp),
        headlineMedium = headlineMedium.copy(fontWeight = FontWeight.Bold, letterSpacing = (-0.4).sp),
        headlineSmall = headlineSmall.copy(fontWeight = FontWeight.SemiBold),
        titleLarge = titleLarge.copy(fontWeight = FontWeight.SemiBold),
        titleMedium = titleMedium.copy(fontWeight = FontWeight.SemiBold),
        labelLarge = labelLarge.copy(fontWeight = FontWeight.SemiBold),
    )
}

/** Digits that line up in a column, for times. */
val MonoDigits = TextStyle(fontFeatureSettings = "tnum", fontWeight = FontWeight.SemiBold)

@Composable
fun SyncdayTheme(
    mode: ThemeMode = ThemeMode.system,
    themeId: ThemeId = ThemeId.default,
    accent: ColorKey? = null,
    content: @Composable () -> Unit,
) {
    val dark = isDark(mode, isSystemInDarkTheme())
    val definition = themeDefinition(themeId)
    val neutrals = if (dark) definition.dark else definition.light
    val accentKey = accent ?: if (dark) definition.accentDark else definition.accentLight
    val colors = SyncdayColors(dark, neutrals, accentKey, ramp(accentKey, dark))
    CompositionLocalProvider(LocalSyncday provides colors) {
        MaterialTheme(
            colorScheme = scheme(dark, neutrals, colors.accent, ramp(ColorKey.red, dark)),
            shapes = shapes,
            typography = typography,
            content = content,
        )
    }
}
