package com.josh.syncday.ui.components

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.josh.syncday.ui.theme.Syncday

/** A titled card of fields, with an optional note under it. */
@Composable
fun Section(title: String, footer: String? = null, padded: Boolean = true, content: @Composable () -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text(
            title.uppercase(), style = MaterialTheme.typography.labelMedium, color = Syncday.colors.neutrals.textSecondary,
            modifier = Modifier.padding(horizontal = 20.dp),
        )
        if (padded) {
            SyncdayCard(Modifier.fillMaxWidth().padding(horizontal = 16.dp)) {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) { content() }
            }
        } else content()
        if (footer != null) Text(
            footer, style = MaterialTheme.typography.bodySmall, color = Syncday.colors.neutrals.textSecondary,
            modifier = Modifier.padding(horizontal = 20.dp),
        )
    }
}

/** Chips scrolling sideways from the screen's edge. */
@Composable
fun ChipRow(content: @Composable () -> Unit) {
    Row(
        Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(horizontal = 16.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp),
    ) { content() }
}

/** A small title over a segmented control, for a handful of fixed choices. */
@Composable
fun <T> Segmented(title: String?, selected: T, options: List<T>, label: (T) -> String, onPick: (T) -> Unit) {
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        if (title != null) Text(title, style = MaterialTheme.typography.labelMedium, color = Syncday.colors.neutrals.textSecondary)
        SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
            options.forEachIndexed { index, option ->
                SegmentedButton(
                    selected = option == selected, onClick = { onPick(option) },
                    shape = SegmentedButtonDefaults.itemShape(index, options.size),
                    icon = {},
                    contentPadding = PaddingValues(horizontal = 4.dp),
                ) { Text(label(option), maxLines = 1, softWrap = false, style = MaterialTheme.typography.labelMedium) }
            }
        }
    }
}
