package com.josh.syncday.ui.theme

import androidx.compose.ui.graphics.Color
import com.josh.syncday.core.domain.ColorKey

/**
 * One colour in its four uses: the full colour, a soft wash behind it, a border
 * and readable text, with what goes on top of the full colour. Generated from
 * OKLCH on iOS; the values are copied so both apps draw exactly the same.
 */
data class Ramp(val base: Color, val soft: Color, val border: Color, val text: Color, val onBase: Color)

private val White = Color.White
private val Ink = Color(0xFF12131A)

fun ramp(key: ColorKey, dark: Boolean): Ramp = if (dark) darkRamp(key) else lightRamp(key)

private fun lightRamp(key: ColorKey): Ramp = when (key) {
        ColorKey.red -> Ramp(Color(0xFFDD5652), Color(0xFFFFD1CB), Color(0xFFF7AFA8), Color(0xFF9B1D22), White)
        ColorKey.coral -> Ramp(Color(0xFFD75F39), Color(0xFFFFD4C3), Color(0xFFF3B39F), Color(0xFF972900), White)
        ColorKey.orange -> Ramp(Color(0xFFD06900), Color(0xFFFFD8B9), Color(0xFFEDB793), Color(0xFF913400), White)
        ColorKey.amber -> Ramp(Color(0xFFB87C00), Color(0xFFF9DFB4), Color(0xFFDEBF8D), Color(0xFF7D4800), White)
        ColorKey.lime -> Ramp(Color(0xFF879200), Color(0xFFE1E9B9), Color(0xFFC2CA92), Color(0xFF545C00), White)
        ColorKey.green -> Ramp(Color(0xFF44A04B), Color(0xFFCAEFCA), Color(0xFFA6D2A7), Color(0xFF006817), White)
        ColorKey.mint -> Ramp(Color(0xFF00A27A), Color(0xFFC1EFDC), Color(0xFF9BD2BC), Color(0xFF006A48), White)
        ColorKey.teal -> Ramp(Color(0xFF00A099), Color(0xFFBDEEEA), Color(0xFF97D1CD), Color(0xFF006863), White)
        ColorKey.cyan -> Ramp(Color(0xFF009CBA), Color(0xFFBAEDFA), Color(0xFF93CFDF), Color(0xFF00647F), White)
        ColorKey.sky -> Ramp(Color(0xFF0094D2), Color(0xFFBEEAFF), Color(0xFF98CCEC), Color(0xFF005D94), White)
        ColorKey.blue -> Ramp(Color(0xFF4089E7), Color(0xFFC6E6FF), Color(0xFFA2C7F8), Color(0xFF0252A7), White)
        ColorKey.indigo -> Ramp(Color(0xFF7E78E6), Color(0xFFDCDEFF), Color(0xFFBCBEF7), Color(0xFF4D43A5), White)
        ColorKey.violet -> Ramp(Color(0xFF9570DD), Color(0xFFE7DAFF), Color(0xFFC9BAF2), Color(0xFF603C9D), White)
        ColorKey.purple -> Ramp(Color(0xFFAB6AC7), Color(0xFFF3D7FF), Color(0xFFD7B6E6), Color(0xFF72368A), White)
        ColorKey.magenta -> Ramp(Color(0xFFBD60B6), Color(0xFFFED3F9), Color(0xFFE2B2DD), Color(0xFF812C7C), White)
        ColorKey.pink -> Ramp(Color(0xFFCA5E96), Color(0xFFFFD3E9), Color(0xFFEBB1CB), Color(0xFF8B2A60), White)
        ColorKey.rose -> Ramp(Color(0xFFCE6179), Color(0xFFFFD3DB), Color(0xFFEDB2BB), Color(0xFF8F2D47), White)
        ColorKey.brown -> Ramp(Color(0xFFA58165), Color(0xFFF0DFD3), Color(0xFFD4C0B2), Color(0xFF6D4D35), White)
        ColorKey.sand -> Ramp(Color(0xFF968867), Color(0xFFE9E2D4), Color(0xFFCBC4B2), Color(0xFF605436), White)
        ColorKey.slate -> Ramp(Color(0xFF748D9F), Color(0xFFD9E5ED), Color(0xFFB9C6D0), Color(0xFF425869), White)
        ColorKey.graphite -> Ramp(Color(0xFF848992), Color(0xFFE0E3E7), Color(0xFFC1C4C9), Color(0xFF51565D), White)
}

private fun darkRamp(key: ColorKey): Ramp = when (key) {
        ColorKey.red -> Ramp(Color(0xFFE26660), Color(0xFF561D1C), Color(0xFF783632), Color(0xFFFFA097), White)
        ColorKey.coral -> Ramp(Color(0xFFDC6E4B), Color(0xFF542111), Color(0xFF753A28), Color(0xFFFFA686), White)
        ColorKey.orange -> Ramp(Color(0xFFD57627), Color(0xFF512500), Color(0xFF713E17), Color(0xFFFFAD70), White)
        ColorKey.amber -> Ramp(Color(0xFFBE8700), Color(0xFF462D00), Color(0xFF644709), Color(0xFFEDBB64), White)
        ColorKey.lime -> Ramp(Color(0xFF909B23), Color(0xFF323700), Color(0xFF4C5215), Color(0xFFC2CD6F), White)
        ColorKey.green -> Ramp(Color(0xFF55A85A), Color(0xFF163C19), Color(0xFF2D5930), Color(0xFF91D993), Ink)
        ColorKey.mint -> Ramp(Color(0xFF2FA984), Color(0xFF003D2C), Color(0xFF1B5945), Color(0xFF7BDAB7), Ink)
        ColorKey.teal -> Ramp(Color(0xFF17A7A1), Color(0xFF003C3A), Color(0xFF135855), Color(0xFF73D8D2), Ink)
        ColorKey.cyan -> Ramp(Color(0xFF00A4C0), Color(0xFF003B47), Color(0xFF085765), Color(0xFF6BD5EE), Ink)
        ColorKey.sky -> Ramp(Color(0xFF2B9DD6), Color(0xFF003751), Color(0xFF195371), Color(0xFF77CFFF), White)
        ColorKey.blue -> Ramp(Color(0xFF5193EA), Color(0xFF14335B), Color(0xFF2B4E7C), Color(0xFF8CC7FF), White)
        ColorKey.indigo -> Ramp(Color(0xFF8784E9), Color(0xFF2E2C5A), Color(0xFF47467B), Color(0xFFB9B9FF), White)
        ColorKey.violet -> Ramp(Color(0xFF9C7CE0), Color(0xFF382856), Color(0xFF524277), Color(0xFFCDB2FF), White)
        ColorKey.purple -> Ramp(Color(0xFFB276CC), Color(0xFF41264D), Color(0xFF5E3E6C), Color(0xFFE2ACFA), White)
        ColorKey.magenta -> Ramp(Color(0xFFC36EBD), Color(0xFF492246), Color(0xFF673A64), Color(0xFFF3A5EC), White)
        ColorKey.pink -> Ramp(Color(0xFFCF6C9E), Color(0xFF4E2138), Color(0xFF6E3953), Color(0xFFFFA3CF), White)
        ColorKey.rose -> Ramp(Color(0xFFD36E83), Color(0xFF50222C), Color(0xFF703A45), Color(0xFFFFA5B6), White)
        ColorKey.brown -> Ramp(Color(0xFFAD8A71), Color(0xFF3F2F24), Color(0xFF5B493B), Color(0xFFDDBDA6), White)
        ColorKey.sand -> Ramp(Color(0xFF9E9172), Color(0xFF383224), Color(0xFF534C3C), Color(0xFFCFC3A7), White)
        ColorKey.slate -> Ramp(Color(0xFF7E96A7), Color(0xFF2A343C), Color(0xFF434F58), Color(0xFFB2C7D7), White)
        ColorKey.graphite -> Ramp(Color(0xFF8D929B), Color(0xFF313337), Color(0xFF4A4D52), Color(0xFFC0C4CC), White)
}
