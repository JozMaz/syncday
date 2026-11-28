package com.josh.syncday.ui

import android.content.Context
import com.josh.syncday.R
import com.josh.syncday.core.habits.HabitUnit
import com.josh.syncday.core.habits.litres
import java.text.DecimalFormatSymbols
import java.text.NumberFormat
import java.util.Locale

/** A habit amount as a person reads it: 250 ml, 1.5 L, 8000 steps, 20 pages, 3×. */
fun Context.habitAmount(amount: Int, unit: HabitUnit, locale: Locale = Locale.getDefault()): String {
    val number = NumberFormat.getIntegerInstance(locale).format(amount)
    return when (unit) {
        HabitUnit.ml -> if (amount < 1000) getString(R.string.amount_ml, number)
        else getString(R.string.amount_l, litres(amount).replace('.', DecimalFormatSymbols.getInstance(locale).decimalSeparator))
        HabitUnit.steps -> resources.getQuantityString(R.plurals.amount_steps, amount, amount)
        HabitUnit.min -> getString(R.string.amount_min, number)
        HabitUnit.pages -> resources.getQuantityString(R.plurals.amount_pages, amount, amount)
        HabitUnit.times -> "$number×"
    }
}

/** One tap's amount, e.g. +250 ml. */
fun Context.habitStep(step: Int, unit: HabitUnit): String = "+" + habitAmount(step, unit)
