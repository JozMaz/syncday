package com.josh.syncday.ui.links

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.stringResource
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.data.api.Account
import com.josh.syncday.ui.root.say
import kotlinx.coroutines.launch

private enum class Step { Asking, Working, Done, Failed }

/**
 * Confirms the signed-in account's own address from the link in a verification
 * email. Nothing is sent until the person says so, and the server only confirms
 * the address of the account asking.
 */
@Composable
fun VerifyEmailScreen(container: AppContainer, token: String, onClose: () -> Unit) {
    EmailLinkFlow(
        container, stringResource(R.string.confirm_address), onClose,
        text = { account, step ->
            val email = account.email ?: ""
            when (step) {
                Step.Asking, Step.Working -> if (account.emailVerified) stringResource(R.string.already_confirmed, email) else stringResource(R.string.confirm_address_q, email)
                Step.Done -> stringResource(R.string.address_confirmed)
                Step.Failed -> stringResource(R.string.link_spent)
            }
        },
        action = stringResource(R.string.confirm),
        canAct = { !it.emailVerified },
        perform = { container.auth.verify(token) },
    )
}

/** Opened from the link sent to a new address: moves the signed-in account to it. */
@Composable
fun ConfirmEmailChangeScreen(container: AppContainer, token: String, onClose: () -> Unit) {
    EmailLinkFlow(
        container, stringResource(R.string.change_email), onClose,
        text = { account, step ->
            when (step) {
                Step.Asking, Step.Working -> stringResource(R.string.confirm_change_q)
                Step.Done -> stringResource(R.string.email_now, account.email ?: "")
                Step.Failed -> stringResource(R.string.email_unchanged)
            }
        },
        action = stringResource(R.string.change_email),
        canAct = { true },
        perform = { container.auth.confirmEmail(token) },
    )
}

/** Once per token: running it again would spend a link already spent. */
@Composable
private fun EmailLinkFlow(
    container: AppContainer,
    title: String,
    onClose: () -> Unit,
    text: @Composable (Account, Step) -> String,
    action: String,
    canAct: (Account) -> Boolean,
    perform: suspend () -> Account,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val haptics = LocalHapticFeedback.current
    val account by container.session.account.collectAsState()
    var step by remember { mutableStateOf(Step.Asking) }
    var message by remember { mutableStateOf<String?>(null) }

    LinkSheet(title, onClose) {
        val current = account
        if (current == null) {
            Text(stringResource(R.string.sign_in_first))
            FilledButton(stringResource(R.string.done), onClick = onClose)
            return@LinkSheet
        }
        Text(text(current, step))
        message?.let { Text(it, color = MaterialTheme.colorScheme.error) }
        if ((step == Step.Asking || step == Step.Working) && canAct(current)) {
            FilledButton(action, busy = step == Step.Working) {
                if (step != Step.Asking) return@FilledButton
                step = Step.Working
                message = null
                scope.launch {
                    step = try {
                        perform()
                        haptics.performHapticFeedback(HapticFeedbackType.Confirm)
                        Step.Done
                    } catch (failure: Exception) {
                        message = context.say(failure)
                        haptics.performHapticFeedback(HapticFeedbackType.Reject)
                        Step.Failed
                    }
                }
            }
        } else FilledButton(stringResource(R.string.done), onClick = onClose)
    }
}
