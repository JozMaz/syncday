package com.josh.syncday.core.notifications

import com.josh.syncday.core.planning.NudgeText
import kotlinx.serialization.Serializable

/**
 * The admin's wording for event reminders, part by part, in each language.
 * Each part is a template: `{title}`, `{countdown}`, `{time}`, `{names}` and
 * `{next}` are filled in on the phone. A part left empty keeps the app's own
 * words in that language.
 */
@Serializable
data class ReminderTemplates(
    /** The notification's title: `{title}`. */
    val title: NudgeText,
    /** The first line: `{countdown}` ("Starts in 10 min") and `{time}`. */
    val countdown: NudgeText,
    /** Another reminder due at the same moment: `{title}` and `{countdown}`. */
    val other: NudgeText,
    /** Events starting together with it: `{names}`. */
    val alongside: NudgeText,
    /** What comes after: `{next}` and `{time}`. */
    val next: NudgeText,
) {
    /** The templates in the app's language, [language] as the app reports it. */
    fun wording(language: String): ReminderWording {
        fun pick(text: NudgeText): String? = when (language.take(2)) {
            "cs" -> text.cs
            "pl" -> text.pl
            else -> text.en
        }.ifEmpty { null }
        return ReminderWording(pick(title), pick(countdown), pick(other), pick(alongside), pick(next))
    }
}

/** The templates in one language; null where the app keeps its own words. */
data class ReminderWording(
    val title: String? = null,
    val countdown: String? = null,
    val other: String? = null,
    val alongside: String? = null,
    val next: String? = null,
) {
    companion object {
        val BUILT_IN = ReminderWording()
    }
}

/** A template with its `{placeholders}` filled; unknown ones are left as typed. */
internal fun fill(template: String, values: Map<String, String>): String =
    values.entries.fold(template) { text, (key, value) -> text.replace("{$key}", value) }
