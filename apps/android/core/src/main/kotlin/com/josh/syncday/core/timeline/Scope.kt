package com.josh.syncday.core.timeline

import com.josh.syncday.core.domain.DaySegment

/** Everything, only personal events, or one group's. Group ids never collide with the words. */
sealed interface Scope {
    val raw: String

    data object All : Scope { override val raw = "all" }
    data object Personal : Scope { override val raw = "personal" }
    data class Group(val id: String) : Scope { override val raw get() = id }

    companion object {
        fun of(raw: String): Scope = when (raw) {
            "all" -> All
            "personal" -> Personal
            else -> Group(raw)
        }
    }
}

fun inScope(groupId: String?, scope: Scope): Boolean = when (scope) {
    Scope.All -> true
    Scope.Personal -> groupId == null
    is Scope.Group -> groupId == scope.id
}

fun inScope(segment: DaySegment, scope: Scope): Boolean = inScope(segment.groupId, scope)

/** The group a new event made in this scope belongs to. */
fun scopeTarget(scope: Scope): String? = (scope as? Scope.Group)?.id

/** A remembered scope for a group that is gone falls back to everything. */
fun resolveScope(stored: String?, groupIds: List<String>): Scope = when {
    stored == "personal" -> Scope.Personal
    !stored.isNullOrEmpty() && stored in groupIds -> Scope.Group(stored)
    else -> Scope.All
}
