package com.josh.syncday.ui.theme

import androidx.compose.ui.graphics.Color
import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.core.domain.ThemeId

/** The greys a theme is built on: page, raised surfaces, lines and three strengths of text. */
data class Neutrals(
    val bg: Color,
    val bgElevated: Color,
    val surface: Color,
    val surfaceSunken: Color,
    val separator: Color,
    val text: Color,
    val textSecondary: Color,
    val textTertiary: Color,
)

/** A full-app look; picking it also picks its accent. */
data class ThemeDefinition(val accentLight: ColorKey, val accentDark: ColorKey, val light: Neutrals, val dark: Neutrals)

fun themeDefinition(id: ThemeId): ThemeDefinition = when (id) {
        ThemeId.default -> ThemeDefinition(ColorKey.blue, ColorKey.indigo, Neutrals(Color(0xFFF2F2F7), Color(0xFFFFFFFF), Color(0xFFFFFFFF), Color(0xFFE9E9EF), Color(0xFFD8D8DE), Color(0xFF12131A), Color(0xFF61616B), Color(0xFF9A9AA4)), Neutrals(Color(0xFF000000), Color(0xFF1C1C1F), Color(0xFF141416), Color(0xFF0B0B0D), Color(0xFF2C2C31), Color(0xFFF5F5F7), Color(0xFF9E9EA8), Color(0xFF6A6A74)))
        ThemeId.midnight -> ThemeDefinition(ColorKey.indigo, ColorKey.blue, Neutrals(Color(0xFFEEF1F8), Color(0xFFFFFFFF), Color(0xFFFFFFFF), Color(0xFFE2E7F2), Color(0xFFCDD4E4), Color(0xFF0E1426), Color(0xFF556079), Color(0xFF8F98AE)), Neutrals(Color(0xFF070B16), Color(0xFF141B2D), Color(0xFF0F1524), Color(0xFF05080F), Color(0xFF232C43), Color(0xFFEEF2FF), Color(0xFF99A3BD), Color(0xFF66708A)))
        ThemeId.paper -> ThemeDefinition(ColorKey.orange, ColorKey.orange, Neutrals(Color(0xFFF6F1E7), Color(0xFFFFFCF5), Color(0xFFFFFCF5), Color(0xFFECE5D6), Color(0xFFDDD3C0), Color(0xFF221C12), Color(0xFF6E6452), Color(0xFFA39884)), Neutrals(Color(0xFF15120D), Color(0xFF221E17), Color(0xFF1B1812), Color(0xFF0F0D09), Color(0xFF332D23), Color(0xFFF4EEE2), Color(0xFFAFA591), Color(0xFF7A715F)))
        ThemeId.forest -> ThemeDefinition(ColorKey.green, ColorKey.green, Neutrals(Color(0xFFEEF3EE), Color(0xFFFFFFFF), Color(0xFFFFFFFF), Color(0xFFE1EAE2), Color(0xFFCBD8CD), Color(0xFF0F1A12), Color(0xFF55665A), Color(0xFF8E9E92)), Neutrals(Color(0xFF08100B), Color(0xFF142019), Color(0xFF0F1813), Color(0xFF050A07), Color(0xFF223128), Color(0xFFEAF4EC), Color(0xFF98AB9D), Color(0xFF66786B)))
        ThemeId.rose -> ThemeDefinition(ColorKey.pink, ColorKey.pink, Neutrals(Color(0xFFF8EFF2), Color(0xFFFFFFFF), Color(0xFFFFFFFF), Color(0xFFEFE1E6), Color(0xFFE0CCD4), Color(0xFF22121A), Color(0xFF735A66), Color(0xFFA8919C)), Neutrals(Color(0xFF12080C), Color(0xFF22131A), Color(0xFF1A0E14), Color(0xFF0C0508), Color(0xFF35202A), Color(0xFFF8EAF0), Color(0xFFB59AA6), Color(0xFF806571)))
}
