package com.josh.syncday.ui

import android.content.Context
import android.text.format.DateFormat
import androidx.compose.runtime.Composable
import androidx.compose.ui.platform.LocalContext
import com.josh.syncday.R
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.time.format.TextStyle
import java.util.Locale

/** "45m", "2h", "1h 30m", in the person's language. */
fun Context.duration(minutes: Int): String {
    val total = maxOf(0, minutes)
    val hours = total / 60
    val mins = total % 60
    return when {
        hours == 0 -> getString(R.string.duration_minutes, mins)
        mins == 0 -> getString(R.string.duration_hours, hours)
        else -> getString(R.string.duration_hours_minutes, hours, mins)
    }
}

@Composable
fun duration(minutes: Int): String = LocalContext.current.duration(minutes)

/** "Thursday, 1 October" without the year, in the order the language writes it. */
fun dayTitle(date: LocalDate, locale: Locale = Locale.getDefault()): String {
    val pattern = DateFormat.getBestDateTimePattern(locale, "EEEEdMMMM")
    return DateTimeFormatter.ofPattern(pattern, locale).format(date).replaceFirstChar { it.titlecase(locale) }
}

/** "Thursday, 1 Oct": the weekday in full, the month short. */
fun dayTitleShortMonth(date: LocalDate, locale: Locale = Locale.getDefault()): String {
    val pattern = DateFormat.getBestDateTimePattern(locale, "EEEEdMMM")
    return DateTimeFormatter.ofPattern(pattern, locale).format(date).replaceFirstChar { it.titlecase(locale) }
}

/** "1 Oct", short. */
fun shortDate(date: LocalDate, locale: Locale = Locale.getDefault()): String =
    DateTimeFormatter.ofPattern(DateFormat.getBestDateTimePattern(locale, "dMMM"), locale).format(date)

/** "Thu, 1 Oct", short with the weekday. */
fun shortDayTitle(date: LocalDate, locale: Locale = Locale.getDefault()): String =
    DateTimeFormatter.ofPattern(DateFormat.getBestDateTimePattern(locale, "EEEdMMM"), locale).format(date)
        .replaceFirstChar { it.titlecase(locale) }

/** The one-letter weekday heading the week strip uses. */
fun weekdayLetter(date: LocalDate, locale: Locale = Locale.getDefault()): String =
    date.dayOfWeek.getDisplayName(TextStyle.NARROW_STANDALONE, locale).uppercase(locale)

fun weekdayShort(date: LocalDate, locale: Locale = Locale.getDefault()): String =
    date.dayOfWeek.getDisplayName(TextStyle.SHORT_STANDALONE, locale).replaceFirstChar { it.titlecase(locale) }

fun weekdayLong(date: LocalDate, locale: Locale = Locale.getDefault()): String =
    date.dayOfWeek.getDisplayName(TextStyle.FULL_STANDALONE, locale).replaceFirstChar { it.titlecase(locale) }
