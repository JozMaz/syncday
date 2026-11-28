package com.josh.syncday.ui.auth

import androidx.compose.animation.AnimatedContent
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.auth.Field
import com.josh.syncday.core.auth.validateCredentials
import com.josh.syncday.core.auth.validateRegistration
import com.josh.syncday.core.groups.isEmail
import com.josh.syncday.data.api.ApiException
import com.josh.syncday.ui.components.AppLogo
import com.josh.syncday.ui.root.FormField
import com.josh.syncday.ui.root.say
import com.josh.syncday.ui.theme.Syncday
import kotlinx.coroutines.launch

private enum class Mode { SignIn, Register, Forgot }

/** Sign in, create an account, or ask for a reset link: one screen, three modes. */
@Composable
fun AuthScreen(container: AppContainer) {
    var mode by rememberSaveable { mutableStateOf(Mode.SignIn) }
    Surface(Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
        Column(
            Modifier.fillMaxSize().systemBarsPadding().imePadding().verticalScroll(rememberScrollState()).padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Spacer(Modifier.height(32.dp))
            AppLogo(88.dp)
            Spacer(Modifier.height(24.dp))
            AnimatedContent(mode, label = "auth") { current ->
                Column(Modifier.widthIn(max = 480.dp).fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
                    when (current) {
                        Mode.SignIn -> SignInForm(container, onRegister = { mode = Mode.Register }, onForgot = { mode = Mode.Forgot })
                        Mode.Register -> RegisterForm(container, onSignIn = { mode = Mode.SignIn })
                        Mode.Forgot -> ForgotForm(container, onBack = { mode = Mode.SignIn })
                    }
                }
            }
        }
    }
}

@Composable
private fun Header(title: String, body: String) {
    Text(title, style = MaterialTheme.typography.headlineMedium, textAlign = TextAlign.Center)
    Spacer(Modifier.height(8.dp))
    Text(body, style = MaterialTheme.typography.bodyLarge, color = Syncday.colors.neutrals.textSecondary, textAlign = TextAlign.Center)
    Spacer(Modifier.height(24.dp))
}

@Composable
private fun SubmitButton(text: String, busy: Boolean, onClick: () -> Unit) {
    Button(onClick = onClick, enabled = !busy, modifier = Modifier.fillMaxWidth().height(52.dp), shape = MaterialTheme.shapes.small) {
        if (busy) CircularProgressIndicator(Modifier.size(20.dp), strokeWidth = 2.dp, color = MaterialTheme.colorScheme.onPrimary)
        else Text(text)
    }
}

@Composable
private fun FormMessage(message: String?) {
    if (message == null) return
    Text(message, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodyMedium, textAlign = TextAlign.Center, modifier = Modifier.padding(vertical = 8.dp))
}

@Composable
private fun SignInForm(container: AppContainer, onRegister: () -> Unit, onForgot: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var email by rememberSaveable { mutableStateOf("") }
    var password by rememberSaveable { mutableStateOf("") }
    var errors by remember { mutableStateOf(emptyMap<Field, String>()) }
    var message by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }

    fun submit() {
        errors = validateCredentials(email, password).mapValues { context.say(it.value) }
        if (errors.isNotEmpty()) return
        busy = true
        message = null
        scope.launch {
            try {
                container.auth.signIn(email, password)
                container.coordinator.syncNow()
            } catch (error: Exception) {
                if (error is ApiException && error.fields.isNotEmpty()) {
                    errors = buildMap {
                        error.fields["email"]?.let { put(Field.Email, it) }
                        error.fields["password"]?.let { put(Field.Password, it) }
                    }
                } else message = context.say(error)
            }
            busy = false
        }
    }

    Header(stringResource(R.string.auth_welcome), stringResource(R.string.auth_welcome_body))
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        FormField(email, { email = it }, stringResource(R.string.email), Modifier.fillMaxWidth(), errors[Field.Email], keyboardType = KeyboardType.Email)
        FormField(password, { password = it }, stringResource(R.string.password), Modifier.fillMaxWidth(), errors[Field.Password], password = true, imeAction = ImeAction.Go, onDone = ::submit)
    }
    FormMessage(message)
    Spacer(Modifier.height(12.dp))
    SubmitButton(stringResource(R.string.sign_in), busy, ::submit)
    TextButton(onClick = onForgot) { Text(stringResource(R.string.forgot_password)) }
    TextButton(onClick = onRegister) { Text(stringResource(R.string.new_here)) }
    Spacer(Modifier.height(12.dp))
    Text(stringResource(R.string.apple_on_android), style = MaterialTheme.typography.bodySmall, color = Syncday.colors.neutrals.textTertiary, textAlign = TextAlign.Center)
}

@Composable
private fun RegisterForm(container: AppContainer, onSignIn: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var email by rememberSaveable { mutableStateOf("") }
    var password by rememberSaveable { mutableStateOf("") }
    var confirm by rememberSaveable { mutableStateOf("") }
    var errors by remember { mutableStateOf(emptyMap<Field, String>()) }
    var message by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    val suggestion = remember(email) { if (isEmail(email)) suggestDomain(email) else null }

    fun submit() {
        errors = validateRegistration(email, password, confirm).mapValues { context.say(it.value) }
        if (errors.isNotEmpty()) return
        busy = true
        message = null
        scope.launch {
            try {
                container.auth.register(email, password)
                container.coordinator.syncNow()
            } catch (error: Exception) {
                if (error is ApiException && error.fields.isNotEmpty()) {
                    errors = buildMap {
                        error.fields["email"]?.let { put(Field.Email, it) }
                        error.fields["password"]?.let { put(Field.Password, it) }
                    }
                } else message = context.say(error)
            }
            busy = false
        }
    }

    Header(stringResource(R.string.auth_create_title), stringResource(R.string.auth_create_body))
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        FormField(email, { email = it }, stringResource(R.string.email), Modifier.fillMaxWidth(), errors[Field.Email], keyboardType = KeyboardType.Email)
        if (suggestion != null) {
            TextButton(onClick = { email = suggestion }) { Text(stringResource(R.string.did_you_mean, suggestion)) }
        }
        FormField(password, { password = it }, stringResource(R.string.password), Modifier.fillMaxWidth(), errors[Field.Password], password = true)
        FormField(confirm, { confirm = it }, stringResource(R.string.repeat_password), Modifier.fillMaxWidth(), errors[Field.ConfirmPassword], password = true, imeAction = ImeAction.Go, onDone = ::submit)
    }
    FormMessage(message)
    Spacer(Modifier.height(12.dp))
    SubmitButton(stringResource(R.string.create_account), busy, ::submit)
    TextButton(onClick = onSignIn) { Text(stringResource(R.string.have_account)) }
    Spacer(Modifier.height(8.dp))
    Text(stringResource(R.string.consent), style = MaterialTheme.typography.bodySmall, color = Syncday.colors.neutrals.textTertiary, textAlign = TextAlign.Center)
}

@Composable
private fun ForgotForm(container: AppContainer, onBack: () -> Unit) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var email by rememberSaveable { mutableStateOf("") }
    var error by remember { mutableStateOf<String?>(null) }
    var sent by rememberSaveable { mutableStateOf(false) }
    var busy by remember { mutableStateOf(false) }

    fun submit() {
        if (!isEmail(email)) {
            error = context.getString(R.string.error_email_invalid)
            return
        }
        busy = true
        scope.launch {
            try {
                container.auth.forgotPassword(email)
                sent = true
                error = null
            } catch (failure: Exception) {
                error = context.say(failure)
            }
            busy = false
        }
    }

    Header(stringResource(R.string.auth_reset_title), stringResource(if (sent) R.string.auth_reset_sent else R.string.auth_reset_body))
    if (!sent) {
        FormField(email, { email = it }, stringResource(R.string.email), Modifier.fillMaxWidth(), error, keyboardType = KeyboardType.Email, imeAction = ImeAction.Go, onDone = ::submit)
        Spacer(Modifier.height(12.dp))
        SubmitButton(stringResource(R.string.send_link), busy, ::submit)
    }
    TextButton(onClick = onBack) { Text(stringResource(R.string.back_to_sign_in)) }
}

private val knownDomains = listOf(
    "gmail.com", "googlemail.com", "icloud.com", "me.com", "mac.com", "outlook.com", "hotmail.com", "live.com", "msn.com",
    "yahoo.com", "ymail.com", "aol.com", "proton.me", "protonmail.com", "gmx.com", "gmx.de", "gmx.net", "mail.com",
    "seznam.cz", "email.cz", "centrum.cz", "atlas.cz", "post.cz", "volny.cz", "tiscali.cz", "outlook.cz",
)

/** "Did you mean gmail.com?" for a domain one or two keystrokes off a common one. */
private fun suggestDomain(email: String): String? {
    val at = email.lastIndexOf('@')
    val domain = email.substring(at + 1).lowercase()
    if (domain in knownDomains) return null
    val best = knownDomains.map { it to editDistance(domain, it) }.filter { it.second in 1..2 }.minByOrNull { it.second } ?: return null
    return email.substring(0, at + 1) + best.first
}

private fun editDistance(a: String, b: String): Int {
    val d = Array(a.length + 1) { IntArray(b.length + 1) }
    for (i in 0..a.length) d[i][0] = i
    for (j in 0..b.length) d[0][j] = j
    for (i in 1..a.length) for (j in 1..b.length) {
        val cost = if (a[i - 1] == b[j - 1]) 0 else 1
        d[i][j] = minOf(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
        if (i > 1 && j > 1 && a[i - 1] == b[j - 2] && a[i - 2] == b[j - 1]) d[i][j] = minOf(d[i][j], d[i - 2][j - 2] + 1)
    }
    return d[a.length][b.length]
}
