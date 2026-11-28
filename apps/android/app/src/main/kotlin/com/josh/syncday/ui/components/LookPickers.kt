package com.josh.syncday.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.ui.theme.Syncday
import com.josh.syncday.ui.theme.symbolIcon
import com.josh.syncday.ui.theme.symbolShelves

/** All 21 colours as round swatches, the chosen one ringed. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun ColorSwatches(selected: ColorKey, enabled: Boolean = true, colors: List<ColorKey> = ColorKey.entries, locked: (ColorKey) -> Boolean = { false }, onPick: (ColorKey) -> Unit) {
    FlowRow(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
        colors.forEach { key ->
            val ramp = Syncday.colors.ramp(key)
            val on = key == selected
            Box(
                Modifier.size(40.dp).clip(CircleShape)
                    .then(if (on) Modifier.border(3.dp, ramp.base, CircleShape) else Modifier)
                    .clickable(enabled = enabled && !locked(key)) { onPick(key) }
                    .padding(if (on) 6.dp else 0.dp).clip(CircleShape).background(ramp.base),
                contentAlignment = Alignment.Center,
            ) {
                if (on) Icon(Icons.Rounded.Check, null, tint = ramp.onBase, modifier = Modifier.size(16.dp))
                if (locked(key)) Icon(Icons.Rounded.Close, null, tint = ramp.onBase.copy(alpha = 0.7f), modifier = Modifier.size(14.dp))
            }
        }
    }
}

/** A button showing the chosen icon; it opens the icon shelves in a sheet. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun IconField(symbol: String, color: ColorKey, enabled: Boolean = true, onPick: (String) -> Unit) {
    var picking by remember { mutableStateOf(false) }
    OutlinedButton(onClick = { picking = true }, enabled = enabled, modifier = Modifier.fillMaxWidth()) {
        Icon(symbolIcon(symbol), null)
        Spacer(Modifier.size(8.dp))
        Text(stringResource(R.string.icon))
    }
    if (picking) {
        ModalBottomSheet(onDismissRequest = { picking = false }) {
            IconPicker(symbol, color) { onPick(it); picking = false }
        }
    }
}

/** The icon shelves, as on iPhone, in a grid to tap. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun IconPicker(selected: String, color: ColorKey, onPick: (String) -> Unit) {
    val ramp = Syncday.colors.ramp(color)
    Column(Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(horizontal = 16.dp, vertical = 8.dp)) {
        symbolShelves.forEach { (_, symbols) ->
            FlowRow(Modifier.fillMaxWidth().padding(vertical = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(8.dp), maxItemsInEachRow = 7) {
                symbols.forEach { name ->
                    val on = name == selected
                    Box(
                        Modifier.weight(1f).height(46.dp).clip(RoundedCornerShape(12.dp))
                            .background(if (on) ramp.base else ramp.soft)
                            .clickable { onPick(name) },
                        contentAlignment = Alignment.Center,
                    ) { Icon(symbolIcon(name), null, tint = if (on) ramp.onBase else ramp.text) }
                }
                repeat((7 - symbols.size % 7) % 7) { Spacer(Modifier.weight(1f)) }
            }
        }
        Spacer(Modifier.height(24.dp))
    }
}
