package com.josh.syncday.core.domain

import com.josh.syncday.core.time.Minutes
import kotlinx.serialization.Serializable

/** What makes two activities look the same to a person. */
interface ActivityLook {
    val name: String
    val symbol: String
    val color: ColorKey
}

/** `symbol` is an SF Symbols name, as the iPhone stores it; the app draws its own counterpart. */
@Serializable
data class Activity(
    override val id: String,
    override val name: String,
    override val symbol: String,
    override val color: ColorKey,
    val defaultDurationMin: Minutes,
    val sortOrder: Int = 0,
    val isArchived: Boolean = false,
    override val groupId: String? = null,
    override val authorId: String? = null,
    override val createdAt: Timestamp,
    override val updatedAt: Timestamp,
    override val deletedAt: Timestamp? = null,
) : SharedRow, ActivityLook

data class ActivityPreset(
    /** The English name, the same in every language, for code that has to find a preset. */
    val key: String,
    override val name: String,
    override val symbol: String,
    override val color: ColorKey,
    val defaultDurationMin: Minutes,
) : ActivityLook

/** The starter activities a new account gets; the app names them in the person's language. */
val activityPresets = listOf(
    ActivityPreset("Sleep", "Sleep", "moon.fill", ColorKey.indigo, 480),
    ActivityPreset("Work", "Work", "laptopcomputer", ColorKey.blue, 480),
    ActivityPreset("Meeting", "Meeting", "person.2.fill", ColorKey.purple, 30),
    ActivityPreset("Lunch", "Lunch", "fork.knife", ColorKey.amber, 45),
    ActivityPreset("Breakfast", "Breakfast", "cup.and.saucer.fill", ColorKey.orange, 30),
    ActivityPreset("Dinner", "Dinner", "takeoutbag.and.cup.and.straw.fill", ColorKey.brown, 60),
    ActivityPreset("Drive", "Drive", "car.fill", ColorKey.cyan, 30),
    ActivityPreset("Gym", "Gym", "figure.strengthtraining.traditional", ColorKey.red, 90),
    ActivityPreset("Run", "Run", "figure.run", ColorKey.green, 45),
    ActivityPreset("Study", "Study", "book.fill", ColorKey.teal, 60),
    ActivityPreset("Focus", "Focus", "brain.head.profile", ColorKey.pink, 90),
    ActivityPreset("Break", "Break", "pause.circle.fill", ColorKey.graphite, 15),
)

/** JavaScript's `trim()`: whitespace and line breaks off both ends. */
val String.trimmed: String get() = trim()

/** Same name, icon and colour: used so a group does not end up with five copies of "Gym". */
fun sameActivityLook(a: ActivityLook, b: ActivityLook): Boolean =
    a.name.trim().lowercase() == b.name.trim().lowercase() && a.symbol == b.symbol && a.color == b.color

private fun normaliseName(name: String): String = name.split(Regex("\\s+")).filter { it.isNotEmpty() }.joinToString(" ").lowercase()

/** Another activity in the same library already going by this name, case and stray spaces aside. */
fun findActivityNamed(candidates: List<Activity>, name: String, groupId: String?, except: String? = null): Activity? {
    val wanted = normaliseName(name)
    if (wanted.isEmpty()) return null
    return candidates.firstOrNull {
        it.id != except && !it.isDeleted && it.groupId == groupId && normaliseName(it.name) == wanted
    }
}

fun findEquivalentActivity(candidates: List<Activity>, template: ActivityLook): Activity? =
    candidates.firstOrNull { sameActivityLook(it, template) }

/**
 * What the picker shows while composing a group event: the group's own
 * activities, plus the personal ones with no counterpart there yet. A personal
 * pick is copied into the group on save.
 */
fun mergeActivityChoices(groupActivities: List<Activity>, personalActivities: List<Activity>): List<Activity> =
    groupActivities + personalActivities.filter { findEquivalentActivity(groupActivities, it) == null }
