package com.josh.syncday.ui.main

import androidx.compose.animation.AnimatedContentTransitionScope
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.consumeWindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.BarChart
import androidx.compose.material.icons.outlined.GridView
import androidx.compose.material.icons.outlined.Settings
import androidx.compose.material.icons.outlined.ViewTimeline
import androidx.compose.material.icons.rounded.BarChart
import androidx.compose.material.icons.rounded.GridView
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.ViewTimeline
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.res.stringResource
import androidx.navigation.compose.NavHost
import androidx.navigation.NavDestination.Companion.hasRoute
import androidx.compose.runtime.LaunchedEffect
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.josh.syncday.app.Link
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.toRoute
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.ui.activities.ActivitiesScreen
import com.josh.syncday.ui.activities.ActivityEditorScreen
import com.josh.syncday.ui.event.EventDetailScreen
import com.josh.syncday.ui.event.EventEditorScreen
import com.josh.syncday.ui.insights.InsightsScreen
import com.josh.syncday.ui.settings.SettingsScreen
import com.josh.syncday.ui.today.TodayScreen
import java.time.LocalDate

enum class Tab(val label: Int, val icon: ImageVector, val selectedIcon: ImageVector) {
    Today(R.string.tab_today, Icons.Outlined.ViewTimeline, Icons.Rounded.ViewTimeline),
    Activities(R.string.tab_activities, Icons.Outlined.GridView, Icons.Rounded.GridView),
    Insights(R.string.tab_insights, Icons.Outlined.BarChart, Icons.Rounded.BarChart),
    Settings(R.string.tab_settings, Icons.Outlined.Settings, Icons.Rounded.Settings),
}

/** The signed-in app: four tabs, and the screens that open over them. */
@Composable
fun MainScreen(container: AppContainer) {
    val controller = rememberNavController()
    val nav = remember(controller) { Nav(controller) }
    var tab by rememberSaveable { mutableStateOf(Tab.Today) }
    val link by container.links.pending.collectAsStateWithLifecycle()
    LaunchedEffect(link) {
        val target = link?.takeIf { it !is Link.Token } ?: return@LaunchedEffect
        container.links.consume(target)
        when (target) {
            is Link.Event -> {
                controller.popBackStack(Routes.Tabs, inclusive = false)
                tab = Tab.Today
                nav.event(target.ruleId, LocalDate.parse(target.date))
            }
            Link.Focus -> if (controller.currentDestination?.hasRoute<Routes.Focus>() != true) nav.focus()
            Link.Today -> {
                controller.popBackStack(Routes.Tabs, inclusive = false)
                tab = Tab.Today
            }
            is Link.Token -> Unit
        }
    }
    NavHost(
        controller,
        startDestination = Routes.Tabs,
        enterTransition = { slideIntoContainer(AnimatedContentTransitionScope.SlideDirection.Start, tween(280)) + fadeIn(tween(280)) },
        exitTransition = { fadeOut(tween(200)) },
        popEnterTransition = { fadeIn(tween(200)) },
        popExitTransition = { slideOutOfContainer(AnimatedContentTransitionScope.SlideDirection.End, tween(280)) + fadeOut(tween(280)) },
    ) {
        composable<Routes.Tabs> { Tabs(container, nav, tab) { tab = it } }
        composable<Routes.Event> { entry ->
            val route = entry.toRoute<Routes.Event>()
            EventDetailScreen(container, nav, route.ruleId, LocalDate.parse(route.date))
        }
        composable<Routes.Editor> { entry ->
            val route = entry.toRoute<Routes.Editor>()
            EventEditorScreen(container, nav, route.ruleId, LocalDate.parse(route.date), route.startMinute.takeIf { it >= 0 }, route.endMinute.takeIf { it >= 0 }, route.groupId)
        }
        composable<Routes.ActivityEditor> { entry ->
            val route = entry.toRoute<Routes.ActivityEditor>()
            ActivityEditorScreen(container, nav, route.id, route.groupId)
        }
        settingsRoutes(container, nav)
    }
}

@Composable
private fun Tabs(container: AppContainer, nav: Nav, tab: Tab, select: (Tab) -> Unit) {
    Scaffold(
        bottomBar = {
            NavigationBar(containerColor = MaterialTheme.colorScheme.surfaceContainer) {
                Tab.entries.forEach { item ->
                    val selected = tab == item
                    NavigationBarItem(
                        selected = selected,
                        onClick = { select(item) },
                        icon = { Icon(if (selected) item.selectedIcon else item.icon, contentDescription = null) },
                        label = { Text(stringResource(item.label)) },
                    )
                }
            }
        },
    ) { padding ->
        Box(Modifier.fillMaxSize().padding(bottom = padding.calculateBottomPadding()).consumeWindowInsets(padding)) {
            when (tab) {
                Tab.Today -> TodayScreen(container, nav)
                Tab.Activities -> ActivitiesScreen(container, nav)
                Tab.Insights -> InsightsScreen(container, nav)
                Tab.Settings -> SettingsScreen(container, nav)
            }
        }
    }
}
