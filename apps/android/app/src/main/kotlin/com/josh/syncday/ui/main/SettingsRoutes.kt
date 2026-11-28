package com.josh.syncday.ui.main

import androidx.navigation.NavGraphBuilder
import androidx.navigation.compose.composable
import androidx.navigation.toRoute
import com.josh.syncday.app.AppContainer
import com.josh.syncday.ui.focus.FocusScreen
import com.josh.syncday.ui.groups.GroupScreen
import com.josh.syncday.ui.groups.NewGroupScreen
import com.josh.syncday.ui.settings.AppearanceScreen
import com.josh.syncday.ui.settings.FeedbackScreen
import com.josh.syncday.ui.settings.ProfileScreen

/** The screens that open over the tabs from Settings, groups and the timer. */
fun NavGraphBuilder.settingsRoutes(container: AppContainer, nav: Nav) {
    composable<Routes.Profile> { ProfileScreen(container, nav) }
    composable<Routes.Appearance> { AppearanceScreen(container, nav) }
    composable<Routes.Notifications> { com.josh.syncday.ui.settings.NotificationsScreen(container, nav) }
    composable<Routes.Feedback> { FeedbackScreen(container, nav) }
    composable<Routes.Templates> { entry -> com.josh.syncday.ui.templates.TemplatesScreen(container, nav, java.time.LocalDate.parse(entry.toRoute<Routes.Templates>().date)) }
    composable<Routes.SaveTemplate> { entry -> com.josh.syncday.ui.templates.SaveTemplateScreen(container, nav, java.time.LocalDate.parse(entry.toRoute<Routes.SaveTemplate>().date)) }
    composable<Routes.FillGap> { entry ->
        val route = entry.toRoute<Routes.FillGap>()
        com.josh.syncday.ui.planning.FillGapScreen(container, nav, java.time.LocalDate.parse(route.date), route.startMinute, route.endMinute, route.groupId)
    }
    composable<Routes.Calendars> { com.josh.syncday.ui.settings.CalendarChoiceScreen(container, nav) }
    composable<Routes.AccountType> { com.josh.syncday.ui.onboarding.AccountTypeSettingScreen(container, nav) }
    composable<Routes.ChangeEmail> { com.josh.syncday.ui.settings.ChangeEmailScreen(container, nav) }
    composable<Routes.Team> { entry -> com.josh.syncday.ui.team.TeamScreen(container, nav, entry.toRoute<Routes.Team>().groupId) }
    composable<Routes.Habit> { entry ->
        val route = entry.toRoute<Routes.Habit>()
        com.josh.syncday.ui.habits.HabitEditorScreen(container, nav, route.id, route.groupId)
    }
    composable<Routes.Group> { entry -> GroupScreen(container, nav, entry.toRoute<Routes.Group>().id) }
    composable<Routes.NewGroup> { entry -> NewGroupScreen(container, nav, entry.toRoute<Routes.NewGroup>().kind) }
    composable<Routes.Focus> { entry ->
        val route = entry.toRoute<Routes.Focus>()
        FocusScreen(container, nav, route.ruleId, route.activityId, route.title, route.endsAt)
    }
}
