package com.josh.syncday.ui.main

import androidx.navigation.NavController
import kotlinx.serialization.Serializable
import java.time.LocalDate

/** Every screen above the tabs, as typed destinations. Dates travel as `YYYY-MM-DD`. */
object Routes {
    @Serializable data object Tabs
    @Serializable data class Event(val ruleId: String, val date: String)
    @Serializable data class Editor(val ruleId: String? = null, val date: String, val startMinute: Int = -1, val endMinute: Int = -1, val groupId: String? = null)
    @Serializable data class ActivityEditor(val id: String? = null, val groupId: String? = null)
    @Serializable data class Group(val id: String)
    @Serializable data class NewGroup(val kind: String? = null)
    @Serializable data object Profile
    @Serializable data object Appearance
    @Serializable data object Notifications
    @Serializable data object Feedback
    @Serializable data object ChangeEmail
    @Serializable data object AccountType
    @Serializable data object Calendars
    @Serializable data class Templates(val date: String)
    @Serializable data class SaveTemplate(val date: String)
    @Serializable data class FillGap(val date: String, val startMinute: Int, val endMinute: Int, val groupId: String? = null)
    @Serializable data class Habit(val id: String? = null, val groupId: String? = null)
    @Serializable data class Focus(val ruleId: String? = null, val activityId: String? = null, val title: String? = null, val endsAt: Long = 0)
    @Serializable data class Team(val groupId: String)
}

/** What screens ask of navigation, so they never touch the controller. */
class Nav(private val controller: NavController) {
    fun back() = controller.popBackStack()
    fun event(ruleId: String, date: LocalDate) = controller.navigate(Routes.Event(ruleId, date.toString()))
    fun newEvent(date: LocalDate, startMinute: Int? = null, endMinute: Int? = null, groupId: String? = null) =
        controller.navigate(Routes.Editor(null, date.toString(), startMinute ?: -1, endMinute ?: -1, groupId))
    fun editEvent(ruleId: String, date: LocalDate) = controller.navigate(Routes.Editor(ruleId, date.toString()))
    fun activity(id: String?, groupId: String? = null) = controller.navigate(Routes.ActivityEditor(id, groupId))
    fun group(id: String) = controller.navigate(Routes.Group(id))
    fun newGroup(kind: String? = null) = controller.navigate(Routes.NewGroup(kind))
    fun profile() = controller.navigate(Routes.Profile)
    fun appearance() = controller.navigate(Routes.Appearance)
    fun notifications() = controller.navigate(Routes.Notifications)
    fun feedback() = controller.navigate(Routes.Feedback)
    fun changeEmail() = controller.navigate(Routes.ChangeEmail)
    fun accountType() = controller.navigate(Routes.AccountType)
    fun calendars() = controller.navigate(Routes.Calendars)
    fun templates(date: LocalDate) = controller.navigate(Routes.Templates(date.toString()))
    fun saveTemplate(date: LocalDate) = controller.navigate(Routes.SaveTemplate(date.toString()))
    fun fillGap(date: LocalDate, startMinute: Int, endMinute: Int, groupId: String?) = controller.navigate(Routes.FillGap(date.toString(), startMinute, endMinute, groupId))
    fun habit(id: String?, groupId: String? = null) = controller.navigate(Routes.Habit(id, groupId))
    fun focus(ruleId: String? = null, activityId: String? = null, title: String? = null, endsAt: Long = 0) =
        controller.navigate(Routes.Focus(ruleId, activityId, title, endsAt))
    fun team(groupId: String) = controller.navigate(Routes.Team(groupId))
}
