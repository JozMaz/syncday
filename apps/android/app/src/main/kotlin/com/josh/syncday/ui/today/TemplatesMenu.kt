package com.josh.syncday.ui.today

import androidx.compose.foundation.layout.Box
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AddToPhotos
import androidx.compose.material.icons.rounded.FilterNone
import androidx.compose.material.icons.rounded.LibraryAdd
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.res.stringResource
import com.josh.syncday.R

/** Day templates from Today's bar: lay one onto the day on screen, or keep this day as one. */
@Composable
fun TemplatesMenu(onUse: () -> Unit, onSave: () -> Unit) {
    var open by remember { mutableStateOf(false) }
    Box {
        IconButton(onClick = { open = true }) { Icon(Icons.Rounded.FilterNone, stringResource(R.string.templates)) }
        DropdownMenu(open, { open = false }) {
            DropdownMenuItem({ Text(stringResource(R.string.use_template)) }, { open = false; onUse() }, leadingIcon = { Icon(Icons.Rounded.AddToPhotos, null) })
            DropdownMenuItem({ Text(stringResource(R.string.save_day_template)) }, { open = false; onSave() }, leadingIcon = { Icon(Icons.Rounded.LibraryAdd, null) })
        }
    }
}
