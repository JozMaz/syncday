package com.josh.syncday.data.auth

import com.josh.syncday.core.domain.AccountType
import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.data.api.Account
import com.josh.syncday.data.api.ApiClient
import com.josh.syncday.data.api.Sent
import com.josh.syncday.data.api.SignedIn
import com.josh.syncday.data.api.Tokens
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put

/** A name field as an edit sends it: left alone, set, or cleared. */
sealed interface NameEdit {
    data object Unchanged : NameEdit
    data class Set(val value: String) : NameEdit
    data object Clear : NameEdit
}

/** Signing in and out, and everything about the person's own account. */
class AuthService(
    private val api: ApiClient,
    private val session: Session,
    /** Runs when the account on this phone changes hands or signs out, to wipe the last person's data. */
    private val adopt: suspend (Account) -> Unit,
    private val signedOut: suspend () -> Unit,
) {
    suspend fun register(email: String, password: String): Account =
        begin(api.send("POST", "/v1/auth/register", credentials(email, password), SignedIn.serializer(), auth = false))

    suspend fun signIn(email: String, password: String): Account =
        begin(api.send("POST", "/v1/auth/login", credentials(email, password), SignedIn.serializer(), auth = false))

    private fun credentials(email: String, password: String) = buildJsonObject {
        put("email", email.trim())
        put("password", password)
        put("deviceId", session.deviceId)
    }

    private suspend fun begin(signed: SignedIn): Account {
        adopt(signed.user)
        session.signIn(Tokens(signed.accessToken, signed.refreshToken), signed.user)
        return signed.user
    }

    /** Ends the session on the server too; the phone signs out even when that fails. */
    suspend fun signOut() {
        val refresh = session.tokens?.refreshToken
        if (refresh != null) runCatching { api.send("POST", "/v1/auth/logout", buildJsonObject { put("refreshToken", refresh) }, auth = false) }
        session.clear()
        signedOut()
    }

    suspend fun refreshAccount(): Account = api.get("/v1/me", Account.serializer()).also(session::update)

    suspend fun updateProfile(
        firstName: NameEdit = NameEdit.Unchanged, lastName: NameEdit = NameEdit.Unchanged, color: ColorKey? = null,
        accountType: AccountType? = null, onboarded: Boolean = false,
    ): Account {
        val body = buildJsonObject {
            fun name(key: String, edit: NameEdit) = when (edit) {
                NameEdit.Unchanged -> Unit
                is NameEdit.Set -> put(key, edit.value.trim())
                NameEdit.Clear -> put(key, JsonNull)
            }
            name("firstName", firstName)
            name("lastName", lastName)
            color?.let { put("color", it.name) }
            accountType?.let { put("accountType", it.name) }
            if (onboarded) put("onboarded", true)
        }
        return api.send("PATCH", "/v1/me", body, Account.serializer()).also(session::update)
    }

    suspend fun uploadAvatar(jpegBase64: String): Account = api.send(
        "PUT", "/v1/me/avatar",
        buildJsonObject {
            put("mimeType", "image/jpeg")
            put("data", jpegBase64)
        },
        Account.serializer(),
    ).also(session::update)

    suspend fun sendVerification(): Boolean = api.send("POST", "/v1/auth/verify/send", JsonObject(emptyMap()), Sent.serializer()).sent

    suspend fun verify(token: String): Account =
        api.send("POST", "/v1/auth/verify", buildJsonObject { put("token", token) }, Account.serializer()).also(session::update)

    suspend fun forgotPassword(email: String) =
        api.send("POST", "/v1/auth/password/forgot", buildJsonObject { put("email", email.trim()) }, auth = false)

    suspend fun resetPassword(token: String, password: String) = api.send(
        "POST", "/v1/auth/password/reset",
        buildJsonObject {
            put("token", token)
            put("password", password)
        },
        auth = false,
    )

    suspend fun changeEmail(email: String, password: String): Boolean = api.send(
        "POST", "/v1/auth/email/change",
        buildJsonObject {
            put("email", email.trim())
            put("password", password)
        },
        Sent.serializer(),
    ).sent

    suspend fun confirmEmail(token: String): Account =
        api.send("POST", "/v1/auth/email/confirm", buildJsonObject { put("token", token) }, Account.serializer()).also(session::update)

    /** Deletes the account for good; the phone is wiped only once the server has done it. */
    suspend fun deleteAccount(password: String?) {
        api.send("DELETE", "/v1/me", buildJsonObject { password?.let { put("password", JsonPrimitive(it)) } })
        session.clear()
        signedOut()
    }

    suspend fun syncPlan(): Account = api.send("POST", "/v1/me/plan/sync", JsonObject(emptyMap()), Account.serializer()).also(session::update)

    suspend fun sendFeedback(kind: String, message: String, context: Map<String, String>) = api.send(
        "POST", "/v1/feedback",
        buildJsonObject {
            put("kind", kind)
            put("message", message)
            put("context", JsonObject(context.mapValues { JsonPrimitive(it.value.take(64)) }))
        },
    )
}
