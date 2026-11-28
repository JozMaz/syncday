package com.josh.syncday.ui.root

import android.app.Activity
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.domain.Plan
import com.josh.syncday.core.domain.ThemeId
import com.josh.syncday.core.domain.ThemeMode
import com.josh.syncday.core.plan.effectiveAccent
import com.josh.syncday.core.plan.effectiveThemeId
import com.josh.syncday.ui.auth.AuthScreen
import com.josh.syncday.ui.links.TokenLinks
import com.josh.syncday.ui.main.MainScreen
import com.josh.syncday.ui.onboarding.AccountTypeScreen
import com.josh.syncday.ui.onboarding.ProfileSetupScreen
import com.josh.syncday.ui.theme.SyncdayTheme
import com.josh.syncday.ui.theme.isDark

/**
 * The look comes from the account's synced settings and plan; then the gate:
 * signed out, profile unfinished, type not chosen, or the app itself.
 */
@Composable
fun App(container: AppContainer) {
    val account by container.session.account.collectAsState()
    val settingsRows by container.queries.settings.collectAsState()
    val settings = settingsRows.firstOrNull { it.id == account?.id }
    val plan = account?.plan ?: Plan.free
    val mode = settings?.themeMode ?: ThemeMode.system
    val dark = isDark(mode, isSystemInDarkTheme())
    SyncdayTheme(
        mode = mode,
        themeId = effectiveThemeId(settings?.themeId ?: ThemeId.default, plan),
        accent = effectiveAccent(settings, dark, plan),
    ) {
        SystemBars(dark)
        val current = account
        when {
            current == null -> AuthScreen(container)
            !current.onboarded -> ProfileSetupScreen(container)
            current.accountType == null -> AccountTypeScreen(container)
            else -> ProvideNotificationAsk { MainScreen(container) }
        }
        TokenLinks(container)
    }
}

/** Status and navigation bar icons follow the app's own light or dark choice, not only the phone's. */
@Composable
private fun SystemBars(dark: Boolean) {
    val view = LocalView.current
    if (view.isInEditMode) return
    SideEffect {
        val window = (view.context as Activity).window
        WindowCompat.getInsetsController(window, view).apply {
            isAppearanceLightStatusBars = !dark
            isAppearanceLightNavigationBars = !dark
        }
    }
}
