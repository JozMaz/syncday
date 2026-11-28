package com.josh.syncday.ui.activities

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.core.auth.TextLimit
import com.josh.syncday.core.auth.clipped
import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.core.domain.findActivityNamed
import com.josh.syncday.core.groups.canWriteEvents
import com.josh.syncday.data.db.Tables
import com.josh.syncday.data.repo.ActivityDraft
import com.josh.syncday.app.AppContainer
import com.josh.syncday.ui.components.SectionLabel
import com.josh.syncday.ui.components.SymbolTile
import com.josh.syncday.ui.components.ColorSwatches
import com.josh.syncday.ui.components.IconField
import com.josh.syncday.ui.components.IconPicker
import com.josh.syncday.ui.components.SyncdayCard
import com.josh.syncday.ui.main.Nav
import com.josh.syncday.ui.root.FormField
import com.josh.syncday.ui.theme.Syncday
import com.josh.syncday.ui.theme.symbolIcon
import com.josh.syncday.ui.theme.symbolShelves
import kotlinx.coroutines.launch

/** Making or changing an activity: its name, colour and icon, and whether the picker shows it. */
@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun ActivityEditorScreen(container: AppContainer, nav: Nav, id: String?, groupId: String?) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val activities by container.queries.activities.collectAsState()
    val directory by container.directory.collectAsState()
    var loaded by remember { mutableStateOf(id == null) }
    var name by rememberSaveable { mutableStateOf("") }
    var color by rememberSaveable { mutableStateOf(ColorKey.blue) }
    var symbol by rememberSaveable { mutableStateOf("star.fill") }
    var shown by rememberSaveable { mutableStateOf(true) }
    var library by remember { mutableStateOf(groupId) }
    var picking by remember { mutableStateOf(false) }
    var deleting by remember { mutableStateOf(false) }
    var usage by remember { mutableIntStateOf(0) }

    LaunchedEffect(id) {
        if (id == null) return@LaunchedEffect
        container.store.get(Tables.activities, id)?.let {
            name = it.name
            color = it.color
            symbol = it.symbol
            shown = !it.isArchived
            library = it.groupId
        }
        usage = container.activities.usage(id)
        loaded = true
    }
    val canEdit = library == null || canWriteEvents(directory.group(library)?.access)
    val duplicate = findActivityNamed(activities, name, library, except = id)

    fun save() {
        scope.launch {
            if (id == null) container.activities.create(ActivityDraft(name, symbol, color, 60, activities.count { it.groupId == library }, library))
            else container.activities.update(id) { it.copy(name = name.trim(), symbol = symbol, color = color, isArchived = !shown) }
            nav.back()
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(stringResource(if (id == null) R.string.new_activity else R.string.activity)) },
                navigationIcon = { IconButton(onClick = { nav.back() }) { Icon(Icons.Rounded.Close, stringResource(R.string.close)) } },
                actions = { if (canEdit) TextButton(onClick = ::save, enabled = name.isNotBlank() && duplicate == null) { Text(stringResource(R.string.save)) } },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background),
            )
        },
    ) { padding ->
        if (!loaded) return@Scaffold
        Column(
            Modifier.fillMaxSize().padding(padding).imePadding().verticalScroll(rememberScrollState()).padding(horizontal = 16.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Box(Modifier.fillMaxWidth().padding(vertical = 8.dp), contentAlignment = Alignment.Center) {
                Box(Modifier.clickable(enabled = canEdit) { picking = true }) { SymbolTile(symbol, color, size = 88.dp) }
            }
            FormField(
                name, { name = it.clipped(TextLimit.NAME) }, stringResource(R.string.activity_name), Modifier.fillMaxWidth(),
                error = duplicate?.let { stringResource(R.string.activity_exists, it.name) },
                capitalization = KeyboardCapitalization.Sentences, imeAction = ImeAction.Done,
            )
            SectionLabel(stringResource(R.string.colour), Modifier.padding(start = 0.dp))
            ColorSwatches(color, enabled = canEdit) { color = it }
            SectionLabel(stringResource(R.string.icon), Modifier.padding(start = 0.dp))
            IconField(symbol, color, enabled = canEdit) { symbol = it }
            if (id != null) {
                SyncdayCard(Modifier.fillMaxWidth(), padding = androidx.compose.foundation.layout.PaddingValues(horizontal = 16.dp, vertical = 6.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Text(stringResource(R.string.show_in_picker), style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
                        Switch(shown, { shown = it }, enabled = canEdit)
                    }
                }
                if (canEdit) OutlinedButton(
                    onClick = { deleting = true }, modifier = Modifier.fillMaxWidth(),
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error),
                ) { Text(stringResource(R.string.delete_activity)) }
            }
            Spacer(Modifier.height(32.dp))
        }
    }

    if (picking) {
        ModalBottomSheet(onDismissRequest = { picking = false }) {
            IconPicker(symbol, color) { symbol = it; picking = false }
        }
    }
    if (deleting && id != null) {
        AlertDialog(
            onDismissRequest = { deleting = false },
            title = { Text(stringResource(R.string.delete_named, name)) },
            text = {
                Text(
                    when (usage) {
                        0 -> stringResource(R.string.activity_unused)
                        1 -> stringResource(R.string.activity_used_one)
                        else -> context.resources.getQuantityString(R.plurals.activity_used_many, usage, usage)
                    },
                )
            },
            confirmButton = {
                TextButton(onClick = { deleting = false; scope.launch { container.activities.delete(id); nav.back() } }) {
                    Text(stringResource(R.string.delete), color = MaterialTheme.colorScheme.error)
                }
            },
            dismissButton = { TextButton(onClick = { deleting = false }) { Text(stringResource(R.string.cancel)) } },
        )
    }
}
