package com.josh.syncday.ui.links

import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.ImeAction
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.auth.Field
import com.josh.syncday.core.auth.validateNewPassword
import com.josh.syncday.ui.root.FormField
import com.josh.syncday.ui.root.say
import com.josh.syncday.ui.theme.Syncday
import kotlinx.coroutines.launch

/** Choosing a new password from the link in a reset email; afterwards the person signs in with it. */
@Composable
fun ResetPasswordScreen(container: AppContainer, token: String, onClose: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var password by remember { mutableStateOf("") }
    var confirm by remember { mutableStateOf("") }
    var errors by remember { mutableStateOf(emptyMap<Field, com.josh.syncday.core.auth.FieldError>()) }
    var message by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    var done by remember { mutableStateOf(false) }

    fun submit() {
        errors = validateNewPassword(password, confirm)
        if (errors.isNotEmpty()) return
        busy = true
        message = null
        scope.launch {
            try {
                container.auth.resetPassword(token, password)
                done = true
            } catch (failure: Exception) {
                message = context.say(failure)
            }
            busy = false
        }
    }

    LinkSheet(stringResource(R.string.choose_new_password), onClose) {
        val secondary = Syncday.colors.neutrals.textSecondary
        if (done) {
            Text(stringResource(R.string.password_changed), color = secondary)
            FilledButton(stringResource(R.string.back_to_sign_in), onClick = onClose)
            return@LinkSheet
        }
        Text(stringResource(R.string.signs_out_elsewhere), color = secondary)
        FormField(password, { password = it; errors = errors - Field.Password }, stringResource(R.string.password), Modifier.fillMaxWidth(), errors[Field.Password]?.let(context::say), password = true)
        FormField(
            confirm, { confirm = it; errors = errors - Field.ConfirmPassword }, stringResource(R.string.repeat_password), Modifier.fillMaxWidth(),
            errors[Field.ConfirmPassword]?.let(context::say), password = true, imeAction = ImeAction.Go, onDone = ::submit,
        )
        message?.let { Text(it, color = MaterialTheme.colorScheme.error) }
        FilledButton(stringResource(R.string.save_password), busy = busy, onClick = ::submit)
    }
}
