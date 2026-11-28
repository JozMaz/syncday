package com.josh.syncday.core.time

/** Minute of the day. May run below 0 or past 1440 for blocks that cross midnight. */
typealias Minutes = Int

const val MINUTES_PER_DAY = 1440

/** Floor division, so negative minutes land on the previous day rather than toward zero. */
fun floorDiv(value: Int, divisor: Int): Int = Math.floorDiv(value, divisor)

fun normalizeMinute(minutes: Minutes): Minutes = Math.floorMod(minutes, MINUTES_PER_DAY)

/** 24-hour `HH:mm`, as every time in the app is shown. */
fun formatMinutes(minutes: Minutes): String {
    val normalized = normalizeMinute(minutes)
    return "%02d:%02d".format(normalized / 60, normalized % 60)
}

fun parseMinutes(value: String): Minutes? {
    val match = Regex("^(\\d{1,2}):(\\d{2})$").matchEntire(value) ?: return null
    val hours = match.groupValues[1].toInt()
    val mins = match.groupValues[2].toInt()
    if (hours > 23 || mins > 59) return null
    return hours * 60 + mins
}

fun formatRange(start: Minutes, end: Minutes): String = "${formatMinutes(start)} – ${formatMinutes(end)}"

/** Rounds half up, like JavaScript's `Math.round`, so -2.5 steps become -2. */
fun jsRound(value: Double): Int = Math.floor(value + 0.5).toInt()

fun roundToStep(minutes: Minutes, step: Int): Minutes = jsRound(minutes.toDouble() / step) * step
