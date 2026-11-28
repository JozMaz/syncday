package com.josh.syncday.data.api

import com.josh.syncday.core.domain.AccountType
import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.core.domain.Plan
import kotlinx.serialization.Serializable

/** The signed-in person as the server describes them. */
@Serializable
data class Account(
    val id: String,
    val email: String? = null,
    val firstName: String? = null,
    val lastName: String? = null,
    /** A path on the API host, e.g. `/v1/avatars/…`. */
    val avatarUrl: String? = null,
    val color: ColorKey = ColorKey.blue,
    val emailVerified: Boolean = false,
    val onboarded: Boolean = false,
    /** A plan this app does not know yet counts as paid rather than failing the account. */
    val plan: Plan = Plan.pro,
    val accountType: AccountType? = null,
    val hasPassword: Boolean = true,
    val signsInWithApple: Boolean = false,
)

@Serializable
data class Tokens(val accessToken: String, val refreshToken: String)

@Serializable
data class SignedIn(val accessToken: String, val refreshToken: String, val user: Account)

@Serializable
data class Sent(val sent: Boolean = false)

@Serializable
data class ErrorBody(val error: String = "", val code: String? = null, val fields: Map<String, String>? = null)

/** A refusal from the server, with its message already in the person's language. */
class ApiException(val status: Int, message: String, val code: String? = null, val fields: Map<String, String> = emptyMap()) :
    Exception(message) {
    /** A plan limit: the app answers these with the paywall. */
    val isLimit: Boolean get() = status == 402 || code in setOf("group_limit", "member_limit", "pro_required")
}

/** No connection, or the server could not be reached. */
class OfflineException(cause: Throwable? = null) : Exception("Offline", cause)

/** The session ended on the server; the app returns to sign-in. */
class SignedOutException : Exception("Signed out")
