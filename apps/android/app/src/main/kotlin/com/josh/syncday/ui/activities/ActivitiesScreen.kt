package com.josh.syncday.ui.activities

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowRight
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.GridView
import androidx.compose.material.icons.rounded.VisibilityOff
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.LargeTopAppBar
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.domain.Activity
import com.josh.syncday.ui.components.EmptyState
import com.josh.syncday.ui.components.GroupDot
import com.josh.syncday.ui.components.SectionLabel
import com.josh.syncday.ui.components.SymbolTile
import com.josh.syncday.ui.components.SyncdayCard
import com.josh.syncday.ui.duration
import com.josh.syncday.ui.main.Nav
import com.josh.syncday.ui.theme.Syncday

/** Every activity, the person's own first, then each group's shelf by name. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ActivitiesScreen(container: AppContainer, nav: Nav) {
    val activities by container.queries.activities.collectAsState()
    val directory by container.directory.collectAsState()
    val bar = TopAppBarDefaults.exitUntilCollapsedScrollBehavior()
    val shelves = activities.groupBy { it.groupId }
    val groupOrder = directory.groups.filter { shelves.containsKey(it.group.id) }
    Scaffold(
        modifier = Modifier.nestedScroll(bar.nestedScrollConnection),
        topBar = {
            LargeTopAppBar(
                title = { Text(stringResource(R.string.activities)) },
                scrollBehavior = bar,
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background, scrolledContainerColor = MaterialTheme.colorScheme.surfaceContainer),
            )
        },
        floatingActionButton = { FloatingActionButton(onClick = { nav.activity(null) }) { Icon(Icons.Rounded.Add, stringResource(R.string.new_activity)) } },
    ) { padding ->
        LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(top = padding.calculateTopPadding(), bottom = 104.dp, start = 16.dp, end = 16.dp)) {
            if (activities.isEmpty()) {
                item {
                    EmptyState(stringResource(R.string.no_activities), stringResource(R.string.activities_hint)) {
                        Icon(Icons.Rounded.GridView, null, tint = Syncday.colors.accent.base, modifier = Modifier.size(48.dp))
                    }
                }
            }
            shelves[null]?.let { personal ->
                item { SectionLabel(stringResource(R.string.personal), Modifier.padding(start = 0.dp)) }
                item { Shelf(personal.sortedWith(compareBy({ it.sortOrder }, { it.name })), nav) }
            }
            groupOrder.forEach { group ->
                item {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        GroupDot(group.colour)
                        SectionLabel(group.group.name)
                    }
                }
                item { Shelf(shelves[group.group.id].orEmpty().sortedWith(compareBy({ it.sortOrder }, { it.name })), nav) }
            }
        }
    }
}

@Composable
private fun Shelf(activities: List<Activity>, nav: Nav) {
    SyncdayCard(Modifier.fillMaxWidth(), padding = PaddingValues(0.dp)) {
        Column {
            activities.forEachIndexed { index, activity ->
                if (index > 0) HorizontalDivider(color = Syncday.colors.neutrals.separator, modifier = Modifier.padding(start = 64.dp))
                Row(
                    Modifier.fillMaxWidth().clickable { nav.activity(activity.id) }.padding(horizontal = 14.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(14.dp),
                ) {
                    SymbolTile(activity.symbol, activity.color, size = 36.dp)
                    Column(Modifier.weight(1f)) {
                        Text(activity.name, style = MaterialTheme.typography.bodyLarge, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Text(duration(activity.defaultDurationMin), style = MaterialTheme.typography.bodySmall, color = Syncday.colors.neutrals.textTertiary)
                    }
                    if (activity.isArchived) Icon(Icons.Rounded.VisibilityOff, stringResource(R.string.hidden_from_picker), tint = Syncday.colors.neutrals.textTertiary, modifier = Modifier.size(18.dp))
                    Icon(Icons.AutoMirrored.Rounded.KeyboardArrowRight, null, tint = Syncday.colors.neutrals.textTertiary)
                }
            }
        }
    }
}
