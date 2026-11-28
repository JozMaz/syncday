package com.josh.syncday.core.plan

import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.core.domain.Plan
import com.josh.syncday.core.domain.ThemeId
import com.josh.syncday.core.domain.UserSettings

enum class PremiumFeature {
    CustomAccent, Themes, Habits, SmartPlanning, Focus, LiveActivity, AppIcons, ExtraWidgets,
    AdvancedInsights, LargeGroups, DayTemplates,
}

fun isPro(plan: Plan): Boolean = plan != Plan.free

/** Every Pro feature comes with any paid plan. */
fun isFeatureAllowed(plan: Plan, @Suppress("UNUSED_PARAMETER") feature: PremiumFeature): Boolean = isPro(plan)

/** Free plans get the house accent: blue in light, indigo in dark. */
fun freeAccent(dark: Boolean): ColorKey = if (dark) ColorKey.indigo else ColorKey.blue

fun effectiveAccent(settings: UserSettings?, dark: Boolean, plan: Plan): ColorKey {
    if (!isPro(plan) || settings == null) return freeAccent(dark)
    return if (dark) settings.accentDark else settings.accentLight
}

fun isAccentLocked(color: ColorKey, dark: Boolean, plan: Plan): Boolean = !isPro(plan) && color != freeAccent(dark)

fun effectiveThemeId(themeId: ThemeId, plan: Plan): ThemeId = if (isPro(plan)) themeId else ThemeId.default

fun canAddPersonalHabit(plan: Plan, personalCount: Int): Boolean =
    isPro(plan) || personalCount < com.josh.syncday.core.habits.FREE_HABIT_LIMIT
