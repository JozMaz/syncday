package com.josh.syncday.ui.links

import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.window.DialogWindowProvider
import androidx.core.view.WindowCompat
import com.josh.syncday.ui.theme.Syncday
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import com.josh.syncday.app.AppContainer
import com.josh.syncday.app.Link

/** Opens a link that carries a one-time secret on top of whatever is showing, signed in or not. */
@Composable
fun TokenLinks(container: AppContainer) {
    val pending by container.links.pending.collectAsState()
    val link = pending as? Link.Token ?: return
    val close = { container.links.consume(link) }
    Dialog(onDismissRequest = close, properties = DialogProperties(usePlatformDefaultWidth = false, decorFitsSystemWindows = false)) {
        DialogBars()
        Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
            when (link) {
                is Link.Invite -> InviteScreen(container, link.token, close)
                is Link.ResetPassword -> ResetPasswordScreen(container, link.token, close)
                is Link.VerifyEmail -> VerifyEmailScreen(container, link.token, close)
                is Link.ChangeEmail -> ConfirmEmailChangeScreen(container, link.token, close)
            }
        }
    }
}

/** A full-screen dialog has its own window, so its bar icons follow the app's light or dark choice too. */
@Composable
private fun DialogBars() {
    val view = LocalView.current
    val dark = Syncday.colors.dark
    SideEffect {
        val window = (view.parent as? DialogWindowProvider)?.window ?: return@SideEffect
        WindowCompat.getInsetsController(window, view).apply {
            isAppearanceLightStatusBars = !dark
            isAppearanceLightNavigationBars = !dark
        }
    }
}
