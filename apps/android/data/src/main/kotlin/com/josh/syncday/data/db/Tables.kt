package com.josh.syncday.data.db

import com.josh.syncday.core.domain.Activity
import com.josh.syncday.core.domain.ChecklistItem
import com.josh.syncday.core.domain.OccurrenceMark
import com.josh.syncday.core.domain.OccurrenceOverride
import com.josh.syncday.core.domain.Reminder
import com.josh.syncday.core.domain.ScheduleRule
import com.josh.syncday.core.domain.UserSettings
import com.josh.syncday.core.focus.FocusSession
import com.josh.syncday.core.groups.EventResponse
import com.josh.syncday.core.groups.GroupMember
import com.josh.syncday.core.groups.GroupNote
import com.josh.syncday.core.groups.Profile
import com.josh.syncday.core.groups.ScheduleGroup
import com.josh.syncday.core.habits.Habit
import com.josh.syncday.core.habits.HabitLog
import com.josh.syncday.core.templates.DayTemplate
import kotlinx.serialization.KSerializer

/**
 * One table the server knows: how its rows are coded and which of their fields
 * the phone's queries look up. `synced` tables are written here and pushed;
 * mirrored ones only ever come down from the server.
 */
class Table<T : Any>(
    val name: String,
    val serializer: KSerializer<T>,
    val synced: Boolean,
    /** Rows that belong to a group go when the person leaves it. */
    val groupScoped: Boolean,
    val id: (T) -> String,
    val updatedAt: (T) -> String,
    val deletedAt: (T) -> String? = { null },
    val groupId: (T) -> String? = { null },
    val ref: (T) -> String? = { null },
    val day: (T) -> String? = { null },
    /** The row as edited at `now`. */
    val touch: (T, String) -> T = { row, _ -> row },
    /** The row as deleted at `now`, or brought back when `now` is null. */
    val bury: (T, String?) -> T = { row, _ -> row },
)

object Tables {
    val activities = Table("activities", Activity.serializer(), synced = true, groupScoped = true,
        id = { it.id }, updatedAt = { it.updatedAt }, deletedAt = { it.deletedAt }, groupId = { it.groupId },
        touch = { row, now -> row.copy(updatedAt = now) }, bury = { row, now -> row.copy(deletedAt = now) })
    val rules = Table("scheduleRules", ScheduleRule.serializer(), synced = true, groupScoped = true,
        id = { it.id }, updatedAt = { it.updatedAt }, deletedAt = { it.deletedAt }, groupId = { it.groupId },
        ref = { it.activityId }, day = { it.startDate.toString() },
        touch = { row, now -> row.copy(updatedAt = now) }, bury = { row, now -> row.copy(deletedAt = now) })
    val overrides = Table("occurrenceOverrides", OccurrenceOverride.serializer(), synced = true, groupScoped = true,
        id = { it.id }, updatedAt = { it.updatedAt }, deletedAt = { it.deletedAt }, groupId = { it.groupId },
        ref = { it.ruleId }, day = { it.occurrenceDate.toString() },
        touch = { row, now -> row.copy(updatedAt = now) }, bury = { row, now -> row.copy(deletedAt = now) })
    val reminders = Table("reminders", Reminder.serializer(), synced = true, groupScoped = false,
        id = { it.id }, updatedAt = { it.updatedAt }, deletedAt = { it.deletedAt }, ref = { it.ruleId },
        touch = { row, now -> row.copy(updatedAt = now) }, bury = { row, now -> row.copy(deletedAt = now) })
    val checklist = Table("checklistItems", ChecklistItem.serializer(), synced = true, groupScoped = true,
        id = { it.id }, updatedAt = { it.updatedAt }, deletedAt = { it.deletedAt }, groupId = { it.groupId },
        ref = { it.ruleId }, day = { it.occurrenceDate?.toString() },
        touch = { row, now -> row.copy(updatedAt = now) }, bury = { row, now -> row.copy(deletedAt = now) })
    val settings = Table("userSettings", UserSettings.serializer(), synced = true, groupScoped = false,
        id = { it.id }, updatedAt = { it.updatedAt }, deletedAt = { it.deletedAt },
        touch = { row, now -> row.copy(updatedAt = now) }, bury = { row, now -> row.copy(deletedAt = now) })
    val marks = Table("occurrenceMarks", OccurrenceMark.serializer(), synced = true, groupScoped = false,
        id = { it.id }, updatedAt = { it.updatedAt }, deletedAt = { it.deletedAt }, ref = { it.ruleId },
        day = { it.occurrenceDate.toString() },
        touch = { row, now -> row.copy(updatedAt = now) }, bury = { row, now -> row.copy(deletedAt = now) })
    val habits = Table("habits", Habit.serializer(), synced = true, groupScoped = true,
        id = { it.id }, updatedAt = { it.updatedAt }, deletedAt = { it.deletedAt }, groupId = { it.groupId },
        touch = { row, now -> row.copy(updatedAt = now) }, bury = { row, now -> row.copy(deletedAt = now) })
    val habitLogs = Table("habitLogs", HabitLog.serializer(), synced = true, groupScoped = true,
        id = { it.id }, updatedAt = { it.updatedAt }, deletedAt = { it.deletedAt }, groupId = { it.groupId },
        ref = { it.habitId }, day = { it.date.toString() },
        touch = { row, now -> row.copy(updatedAt = now) }, bury = { row, now -> row.copy(deletedAt = now) })
    val focusSessions = Table("focusSessions", FocusSession.serializer(), synced = true, groupScoped = false,
        id = { it.id }, updatedAt = { it.updatedAt }, deletedAt = { it.deletedAt }, ref = { it.ruleId },
        day = { it.date.toString() },
        touch = { row, now -> row.copy(updatedAt = now) }, bury = { row, now -> row.copy(deletedAt = now) })
    val responses = Table("eventResponses", EventResponse.serializer(), synced = true, groupScoped = true,
        id = { it.id }, updatedAt = { it.updatedAt }, deletedAt = { it.deletedAt }, groupId = { it.groupId },
        ref = { it.ruleId }, day = { it.occurrenceDate.toString() },
        touch = { row, now -> row.copy(updatedAt = now) }, bury = { row, now -> row.copy(deletedAt = now) })
    val notes = Table("groupNotes", GroupNote.serializer(), synced = true, groupScoped = true,
        id = { it.id }, updatedAt = { it.updatedAt }, deletedAt = { it.deletedAt }, groupId = { it.groupId },
        touch = { row, now -> row.copy(updatedAt = now) }, bury = { row, now -> row.copy(deletedAt = now) })
    val templates = Table("dayTemplates", DayTemplate.serializer(), synced = true, groupScoped = false,
        id = { it.id }, updatedAt = { it.updatedAt }, deletedAt = { it.deletedAt },
        touch = { row, now -> row.copy(updatedAt = now) }, bury = { row, now -> row.copy(deletedAt = now) })

    val groups = Table("groups", ScheduleGroup.serializer(), synced = false, groupScoped = false,
        id = { it.id }, updatedAt = { it.updatedAt }, deletedAt = { it.deletedAt }, groupId = { it.id })
    val members = Table("groupMembers", GroupMember.serializer(), synced = false, groupScoped = false,
        id = { it.id }, updatedAt = { it.updatedAt }, deletedAt = { it.deletedAt }, groupId = { it.groupId }, ref = { it.userId })
    val profiles = Table("profiles", Profile.serializer(), synced = false, groupScoped = false,
        id = { it.id }, updatedAt = { it.updatedAt })

    /** The order rows are applied in, so a rule never arrives before its activity. */
    val synced: List<Table<*>> = listOf(
        activities, rules, overrides, reminders, checklist, settings, marks, habits, habitLogs,
        focusSessions, responses, notes, templates,
    )
    val mirrored: List<Table<*>> = listOf(groups, members, profiles)
    val all: List<Table<*>> = mirrored + synced
    val byName: Map<String, Table<*>> = all.associateBy { it.name }
}
