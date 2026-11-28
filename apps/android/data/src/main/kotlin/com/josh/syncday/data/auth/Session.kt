package com.josh.syncday.data.auth

import android.content.Context
import com.josh.syncday.core.newId
import com.josh.syncday.data.api.Account
import com.josh.syncday.data.api.Tokens
import com.josh.syncday.data.db.wireJson
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/**
 * Who is signed in on this phone: the account as last seen, and the tokens to
 * act for them. The tokens are encrypted; the account is not secret.
 */
class Session(context: Context, private val secure: SecureStore) {
    private val prefs = context.getSharedPreferences("session", Context.MODE_PRIVATE)
    private val _account = MutableStateFlow(readAccount())
    val account: StateFlow<Account?> = _account.asStateFlow()

    /** Read from the Keystore on first use rather than while the app starts. */
    @Volatile
    private var cachedTokens: Tokens? = null

    @Volatile
    private var loaded = false

    private fun loadTokens(): Tokens? {
        if (!loaded) synchronized(this) {
            if (!loaded) {
                cachedTokens = secure.read("tokens")?.let { runCatching { wireJson.decodeFromString<Tokens>(it) }.getOrNull() }
                loaded = true
            }
        }
        return cachedTokens
    }

    /** One id per install, sent with every sign-in so the server can tie a session to this phone. */
    val deviceId: String
        get() = prefs.getString("device", null) ?: newId().also { prefs.edit().putString("device", it).apply() }

    val tokens: Tokens? get() = loadTokens()

    val isSignedIn: Boolean get() = _account.value != null && loadTokens() != null

    fun store(tokens: Tokens) {
        loaded = true
        cachedTokens = tokens
        secure.write("tokens", wireJson.encodeToString(Tokens.serializer(), tokens))
    }

    fun update(account: Account) {
        prefs.edit().putString("account", wireJson.encodeToString(Account.serializer(), account)).apply()
        _account.value = account
    }

    fun signIn(tokens: Tokens, account: Account) {
        store(tokens)
        update(account)
    }

    fun clear() {
        loaded = true
        cachedTokens = null
        secure.write("tokens", null)
        prefs.edit().remove("account").apply()
        _account.value = null
    }

    private fun readAccount(): Account? =
        prefs.getString("account", null)?.let { runCatching { wireJson.decodeFromString<Account>(it) }.getOrNull() }
}
