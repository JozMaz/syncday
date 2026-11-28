package com.josh.syncday.app

import android.content.Intent
import android.net.Uri
import com.josh.syncday.BuildConfig
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow

/** Somewhere the app was asked to open from outside: a notification, a widget or a link. */
sealed interface Link {
    data class Event(val ruleId: String, val date: String) : Link
    data object Focus : Link
    data object Today : Link

    /** A link carrying a one-time secret; each opens its own screen over whatever is showing. */
    sealed interface Token : Link { val token: String }
    data class Invite(override val token: String) : Token
    data class ResetPassword(override val token: String) : Token
    data class VerifyEmail(override val token: String) : Token
    data class ChangeEmail(override val token: String) : Token
}

/** Holds the latest outside request until the screens that can act on it are up. */
class Links {
    private val _pending = MutableStateFlow<Link?>(null)
    val pending: StateFlow<Link?> = _pending.asStateFlow()

    fun open(link: Link) {
        _pending.value = link
    }

    fun consume(link: Link) {
        _pending.compareAndSet(link, null)
    }

    fun open(intent: Intent?) {
        linkOf(intent)?.let(::open)
    }

    companion object {
        const val KIND = "link.kind"
        const val RULE = "link.ruleId"
        const val DATE = "link.date"

        /** The host whose `/l/` links are ours, as on iPhone: the production API's. */
        private const val PRODUCTION_HOST = "syncday-api.joz-maz-work.workers.dev"
        private val tokenPattern = Regex("[A-Za-z0-9_-]{1,512}")

        fun linkOf(intent: Intent?): Link? {
            intent ?: return null
            intent.data?.let { return linkOf(it) }
            return when (intent.getStringExtra(KIND)) {
                "event" -> {
                    val rule = intent.getStringExtra(RULE) ?: return null
                    Link.Event(rule, intent.getStringExtra(DATE) ?: return null)
                }
                "focus" -> Link.Focus
                "today" -> Link.Today
                else -> null
            }
        }

        /**
         * `https://<host>/l/<kind>#<token>`, with the token in the fragment so it
         * never reaches a server log, or `syncday://invite/<token>` from older invitations.
         */
        fun linkOf(uri: Uri): Link? = when (uri.scheme?.lowercase()) {
            "https" -> {
                val hosts = setOf(PRODUCTION_HOST, Uri.parse(BuildConfig.API_URL).host)
                val segments = uri.pathSegments
                val token = uri.fragment
                if (uri.host?.lowercase() !in hosts || uri.port != -1 || uri.userInfo != null || uri.query != null ||
                    segments.size != 2 || segments[0] != "l" || token == null || !tokenPattern.matches(token)
                ) null
                else when (segments[1]) {
                    "invite" -> Link.Invite(token)
                    "reset" -> Link.ResetPassword(token)
                    "verify" -> Link.VerifyEmail(token)
                    "email" -> Link.ChangeEmail(token)
                    else -> null
                }
            }
            "syncday" -> {
                val token = uri.pathSegments.singleOrNull()
                if (uri.host == "invite" && token != null && tokenPattern.matches(token)) Link.Invite(token) else null
            }
            else -> null
        }
    }
}
