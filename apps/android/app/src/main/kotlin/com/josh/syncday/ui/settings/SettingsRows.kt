package com.josh.syncday.ui.settings

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowRight
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.josh.syncday.ui.components.SyncdayCard
import com.josh.syncday.ui.theme.Syncday

/** A card of rows separated by hairlines, as Settings groups everything. */
@Composable
fun RowGroup(content: @Composable RowGroupScope.() -> Unit) {
    SyncdayCard(Modifier.fillMaxWidth(), padding = PaddingValues(0.dp)) {
        Column { RowGroupScope().content() }
    }
}

class RowGroupScope {
    private var count = 0

    @Composable
    fun Divided(content: @Composable () -> Unit) {
        if (count++ > 0) HorizontalDivider(color = Syncday.colors.neutrals.separator, modifier = Modifier.padding(start = 16.dp))
        content()
    }
}

@Composable
fun RowGroupScope.LinkRow(
    title: String,
    value: String? = null,
    icon: ImageVector? = null,
    iconTint: Color? = null,
    titleColor: Color? = null,
    chevron: Boolean = true,
    onClick: (() -> Unit)? = null,
) = Divided {
    Row(
        Modifier.fillMaxWidth().then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier).padding(horizontal = 16.dp, vertical = 14.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(14.dp),
    ) {
        icon?.let { Icon(it, null, tint = iconTint ?: Syncday.colors.accent.base, modifier = Modifier.size(22.dp)) }
        Text(title, style = MaterialTheme.typography.bodyLarge, color = titleColor ?: Syncday.colors.neutrals.text, modifier = Modifier.weight(1f), maxLines = 1, overflow = TextOverflow.Ellipsis)
        value?.let { Text(it, style = MaterialTheme.typography.bodyLarge, color = Syncday.colors.neutrals.textSecondary, maxLines = 1) }
        if (chevron && onClick != null) Icon(Icons.AutoMirrored.Rounded.KeyboardArrowRight, null, tint = Syncday.colors.neutrals.textTertiary)
    }
}

@Composable
fun RowGroupScope.SwitchRow(title: String, checked: Boolean, subtitle: String? = null, enabled: Boolean = true, onChange: (Boolean) -> Unit) = Divided {
    Row(Modifier.fillMaxWidth().clickable(enabled = enabled) { onChange(!checked) }.padding(horizontal = 16.dp, vertical = 10.dp), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.bodyLarge)
            subtitle?.let { Text(it, style = MaterialTheme.typography.bodySmall, color = Syncday.colors.neutrals.textSecondary) }
        }
        Switch(checked, onChange, enabled = enabled)
    }
}

@Composable
fun RowGroupScope.Custom(content: @Composable () -> Unit) = Divided(content)
