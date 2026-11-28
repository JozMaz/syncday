package com.josh.syncday.core

import com.josh.syncday.core.domain.DetailScope
import com.josh.syncday.core.domain.Frequency
import com.josh.syncday.core.domain.OccurrenceOverride
import com.josh.syncday.core.domain.OverrideStatus
import com.josh.syncday.core.domain.Priority
import com.josh.syncday.core.domain.ScheduleRule
import com.josh.syncday.core.time.WeekdayMask
import java.time.LocalDate

private var counter = 0

fun day(value: String): LocalDate = LocalDate.parse(value)

fun makeRule(
    id: String = "rule-${counter++}", activityId: String = "activity-1", startMinute: Int = 540, durationMin: Int = 60,
    freq: Frequency = Frequency.none, interval: Int = 1, byWeekday: WeekdayMask? = null, byMonthDay: Int? = null,
    startDate: String = "2026-08-24", untilDate: String? = null, priority: Priority = Priority.none,
    groupId: String? = null, deletedAt: String? = null,
) = ScheduleRule(
    id = id, activityId = activityId, startMinute = startMinute, durationMin = durationMin, freq = freq,
    detailScope = DetailScope.series, interval = interval, byWeekday = byWeekday, byMonthDay = byMonthDay,
    startDate = day(startDate), untilDate = untilDate?.let(::day), priority = priority, groupId = groupId,
    createdAt = "2026-08-01T00:00:00.000Z", updatedAt = "2026-08-01T00:00:00.000Z", deletedAt = deletedAt,
)

fun makeOverride(
    ruleId: String, occurrenceDate: String, status: OverrideStatus = OverrideStatus.modified, startMinute: Int? = null,
    durationMin: Int? = null, activityId: String? = null, priority: Priority? = null, title: String? = null, deletedAt: String? = null,
) = OccurrenceOverride(
    id = "override-${counter++}", ruleId = ruleId, occurrenceDate = day(occurrenceDate), status = status,
    startMinute = startMinute, durationMin = durationMin, activityId = activityId, title = title, priority = priority,
    createdAt = "2026-08-01T00:00:00.000Z", updatedAt = "2026-08-01T00:00:00.000Z", deletedAt = deletedAt,
)

const val TEST_STAMP = "2026-08-01T00:00:00.000Z"

fun makeActivity(
    id: String = "activity-${counter++}", name: String = "Work", defaultDurationMin: Int = 60, sortOrder: Int = 0,
    isArchived: Boolean = false, deletedAt: String? = null,
) = com.josh.syncday.core.domain.Activity(
    id = id, name = name, symbol = "laptopcomputer", color = com.josh.syncday.core.domain.ColorKey.blue,
    defaultDurationMin = defaultDurationMin, sortOrder = sortOrder, isArchived = isArchived,
    createdAt = TEST_STAMP, updatedAt = TEST_STAMP, deletedAt = deletedAt,
)

fun makeReminder(
    ruleId: String = "rule-1", anchor: com.josh.syncday.core.domain.ReminderAnchor = com.josh.syncday.core.domain.ReminderAnchor.start,
    offsetMin: Int = -5, enabled: Boolean = true, deletedAt: String? = null,
) = com.josh.syncday.core.domain.Reminder(
    id = "reminder-${counter++}", ruleId = ruleId, anchor = anchor, offsetMin = offsetMin, enabled = enabled,
    createdAt = TEST_STAMP, updatedAt = TEST_STAMP, deletedAt = deletedAt,
)

fun makeSegment(
    ruleId: String = "rule-1", activityId: String = "activity-1", date: String = "2026-08-24", occurrenceDate: String = "2026-08-24",
    startMinute: Int = 540, endMinute: Int? = null, priority: Priority = Priority.none, continuesFromPrevDay: Boolean = false,
) = com.josh.syncday.core.domain.DaySegment(
    key = "segment-${counter++}", occurrenceKey = "occurrence-${counter++}", ruleId = ruleId, activityId = activityId,
    date = day(date), occurrenceDate = day(occurrenceDate), startMinute = startMinute, endMinute = endMinute ?: (startMinute + 60),
    priority = priority, continuesFromPrevDay = continuesFromPrevDay,
)

fun makeHabit(
    id: String = "water", target: Int = com.josh.syncday.core.habits.waterPreset.target, byWeekday: WeekdayMask? = null,
    remindEveryMin: Int? = com.josh.syncday.core.habits.waterPreset.remindEveryMin, isArchived: Boolean = false,
) = com.josh.syncday.core.habits.waterPreset.let { preset ->
    com.josh.syncday.core.habits.Habit(
        id = id, name = preset.name, symbol = preset.symbol, color = preset.color, kind = preset.kind, unit = preset.unit,
        target = target, step = preset.step, byWeekday = byWeekday, remindEveryMin = remindEveryMin,
        windowFrom = preset.windowFrom, windowTo = preset.windowTo, isArchived = isArchived, createdAt = "", updatedAt = "",
    )
}

fun makeLog(habitId: String = "water", date: String = "2026-09-29", amount: Int = 250, minute: Int = 600) =
    com.josh.syncday.core.habits.HabitLog(id = "log-${counter++}", habitId = habitId, date = day(date), amount = amount, minute = minute, createdAt = "", updatedAt = "")
