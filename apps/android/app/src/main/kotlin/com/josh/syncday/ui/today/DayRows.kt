package com.josh.syncday.ui.today

import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.Campaign
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.EventAvailable
import androidx.compose.material.icons.rounded.Layers
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FilterChipDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.core.timeline.Gap
import com.josh.syncday.core.timeline.Scope
import com.josh.syncday.data.query.GroupState
import com.josh.syncday.ui.components.EmptyState
import com.josh.syncday.ui.components.GroupDot
import com.josh.syncday.ui.components.SyncdayCard
import com.josh.syncday.ui.duration
import com.josh.syncday.ui.theme.Syncday

/** Free time between plans: tap to plan something there. */
@Composable
fun GapRow(gap: Gap, showFill: Boolean, onPlan: () -> Unit, onFill: () -> Unit) {
    val n = Syncday.colors.neutrals
    Row(
        Modifier.fillMaxWidth().height(34.dp).clickable(onClick = onPlan).padding(start = (RAIL_WIDTH + 8).dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(10.dp),
    ) {
        HorizontalDivider(Modifier.weight(1f), color = n.separator)
        Text(stringResource(R.string.time_free, duration(gap.minutes)), style = MaterialTheme.typography.labelMedium, color = n.textTertiary)
        if (showFill) {
            val accent = Syncday.colors.accent
            androidx.compose.material3.Surface(onClick = onFill, shape = androidx.compose.foundation.shape.CircleShape, color = accent.soft) {
                Row(Modifier.height(22.dp).padding(horizontal = 9.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Rounded.AutoAwesome, null, tint = accent.text, modifier = Modifier.size(11.dp))
                    Text(stringResource(R.string.fill), style = MaterialTheme.typography.labelSmall, color = accent.text, modifier = Modifier.padding(start = 4.dp))
                }
            }
        }
        HorizontalDivider(Modifier.weight(1f), color = n.separator)
    }
}

@Composable
fun EmptyDay() {
    EmptyState(stringResource(R.string.nothing_planned), stringResource(R.string.tap_plus)) {
        Icon(Icons.Rounded.EventAvailable, null, tint = Syncday.colors.accent.base, modifier = Modifier.size(48.dp))
    }
}

/** All, Personal or one group: what Today shows and where new events go. */
@Composable
fun ScopeChips(scope: Scope, groups: List<GroupState>, onSelect: (Scope) -> Unit) {
    Row(
        Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(horizontal = 16.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) {
        FilterChip(
            selected = scope == Scope.All, onClick = { onSelect(Scope.All) },
            label = { Text(stringResource(R.string.scope_all)) },
            leadingIcon = { Icon(Icons.Rounded.Layers, null, Modifier.size(FilterChipDefaults.IconSize)) },
        )
        FilterChip(
            selected = scope == Scope.Personal, onClick = { onSelect(Scope.Personal) },
            label = { Text(stringResource(R.string.scope_personal)) },
            leadingIcon = { Icon(Icons.Rounded.Person, null, Modifier.size(FilterChipDefaults.IconSize)) },
        )
        groups.forEach { group ->
            val selected = scope == Scope.Group(group.group.id)
            FilterChip(
                selected = selected, onClick = { onSelect(Scope.Group(group.group.id)) },
                label = { Text(group.group.name) },
                leadingIcon = { GroupDot(group.colour) },
            )
        }
    }
}

/** The newest announcement from someone else, until it is dismissed. */
@Composable
fun AnnouncementBanner(text: String, from: String, onDismiss: () -> Unit) {
    SyncdayCard(Modifier.fillMaxWidth().padding(horizontal = 16.dp), padding = androidx.compose.foundation.layout.PaddingValues(start = 16.dp, top = 12.dp, bottom = 12.dp, end = 4.dp)) {
        Row(verticalAlignment = Alignment.Top) {
            Icon(Icons.Rounded.Campaign, null, tint = Syncday.colors.accent.base, modifier = Modifier.padding(top = 2.dp).size(22.dp))
            Column(Modifier.padding(start = 12.dp).weight(1f)) {
                Text(text, style = MaterialTheme.typography.bodyLarge)
                Text(from, style = MaterialTheme.typography.labelMedium, color = Syncday.colors.neutrals.textTertiary)
            }
            IconButton(onClick = onDismiss) { Icon(Icons.Rounded.Close, stringResource(R.string.dismiss), tint = Syncday.colors.neutrals.textTertiary) }
        }
    }
}
