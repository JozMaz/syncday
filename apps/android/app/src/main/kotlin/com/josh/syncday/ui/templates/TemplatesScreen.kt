package com.josh.syncday.ui.templates

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.FilterNone
import androidx.compose.material.icons.rounded.MoreVert
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.pluralStringResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.auth.TextLimit
import com.josh.syncday.core.domain.Activity
import com.josh.syncday.core.templates.DayTemplate
import com.josh.syncday.core.time.formatMinutes
import com.josh.syncday.ui.components.Section
import com.josh.syncday.ui.dayTitle
import com.josh.syncday.ui.main.Nav
import com.josh.syncday.ui.theme.Syncday
import kotlinx.coroutines.launch
import java.time.LocalDate

/** The saved templates, one tap from laying them onto the day on screen. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TemplatesScreen(container: AppContainer, nav: Nav, date: LocalDate) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val haptics = LocalHapticFeedback.current
    val templates by container.queries.templates.collectAsState()
    val activities by container.queries.activities.collectAsState()
    val directory by container.directory.collectAsState()
    var choice by remember { mutableStateOf<DayTemplate?>(null) }
    var renaming by remember { mutableStateOf<DayTemplate?>(null) }
    var skipped by remember { mutableStateOf<Int?>(null) }
    val byId = activities.associateBy { it.id }
    val day = dayTitle(date)

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(stringResource(R.string.templates)) },
                navigationIcon = { IconButton(onClick = { nav.back() }) { Icon(Icons.Rounded.Close, stringResource(R.string.close)) } },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background),
            )
        },
    ) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(vertical = 8.dp)) {
            if (templates.isEmpty()) TemplatesEmpty()
            else Section(stringResource(R.string.templates), footer = stringResource(R.string.templates_footer, day)) {
                templates.sortedBy { it.createdAt }.forEach { template ->
                    TemplateRow(template, byId, onOpen = { choice = template }, onRename = { renaming = template }, onDelete = { scope.launch { container.templates.delete(template.id) } })
                }
            }
        }
    }

    choice?.let { template ->
        AlertDialog(
            onDismissRequest = { choice = null },
            title = { Text(pluralStringResource(R.plurals.add_plans_q, template.items.size, template.items.size, day)) },
            text = { Text(stringResource(R.string.add_plans_body)) },
            confirmButton = {
                TextButton(onClick = {
                    choice = null
                    scope.launch {
                        val result = container.templates.apply(template, date, directory.writable.map { it.group.id }.toSet())
                        haptics.performHapticFeedback(HapticFeedbackType.Confirm)
                        if (result.skipped > 0) skipped = result.skipped else nav.back()
                    }
                }) { Text(stringResource(R.string.add_plans)) }
            },
            dismissButton = { TextButton(onClick = { choice = null }) { Text(stringResource(R.string.cancel)) } },
        )
    }
    renaming?.let { template -> RenameDialog(template.name, onDismiss = { renaming = null }) { name -> renaming = null; scope.launch { container.templates.rename(template.id, name) } } }
    skipped?.let { count ->
        AlertDialog(
            onDismissRequest = { skipped = null; nav.back() },
            title = { Text(stringResource(R.string.plans_left_out)) },
            text = { Text(context.resources.getQuantityString(R.plurals.plans_skipped, count, count)) },
            confirmButton = { TextButton(onClick = { skipped = null; nav.back() }) { Text(stringResource(R.string.ok)) } },
        )
    }
}

/** A saved template: its name, how many plans and the hours they cover, and the colours in it. */
@Composable
private fun TemplateRow(template: DayTemplate, activities: Map<String, Activity>, onOpen: () -> Unit, onRename: () -> Unit, onDelete: () -> Unit) {
    var menu by remember { mutableStateOf(false) }
    val count = template.items.size
    val span = template.span
    val summary = if (span == null) pluralStringResource(R.plurals.plans_count, count, count)
    else pluralStringResource(R.plurals.plans_span, count, count, formatMinutes(span.first), formatMinutes(span.second))
    val colors = template.items.mapNotNull { activities[it.activityId]?.color }.distinct().take(4)
    val surface = MaterialTheme.colorScheme.surfaceContainerLowest
    Row(Modifier.fillMaxWidth().clickable(onClick = onOpen), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
            Text(template.name, style = MaterialTheme.typography.titleSmall)
            Text(summary, style = MaterialTheme.typography.bodySmall, color = Syncday.colors.neutrals.textSecondary)
        }
        Row {
            colors.forEachIndexed { index, color ->
                Box(Modifier.offset(x = (-4 * index).dp).size(12.dp).background(Syncday.colors.ramp(color).base, CircleShape).border(2.dp, surface, CircleShape))
            }
        }
        Box {
            IconButton(onClick = { menu = true }) { Icon(Icons.Rounded.MoreVert, null, tint = Syncday.colors.neutrals.textTertiary) }
            DropdownMenu(menu, { menu = false }) {
                DropdownMenuItem({ Text(stringResource(R.string.rename)) }, { menu = false; onRename() }, leadingIcon = { Icon(Icons.Rounded.Edit, null) })
                DropdownMenuItem(
                    { Text(stringResource(R.string.delete), color = MaterialTheme.colorScheme.error) }, { menu = false; onDelete() },
                    leadingIcon = { Icon(Icons.Rounded.Delete, null, tint = MaterialTheme.colorScheme.error) },
                )
            }
        }
    }
}

@Composable
private fun RenameDialog(current: String, onDismiss: () -> Unit, onSave: (String) -> Unit) {
    var name by remember { mutableStateOf(current) }
    val trimmed = name.trim()
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(stringResource(R.string.rename_template)) },
        text = { OutlinedTextField(name, { name = it.take(TextLimit.NAME) }, singleLine = true, label = { Text(stringResource(R.string.name)) }) },
        confirmButton = { TextButton(onClick = { onSave(trimmed) }, enabled = trimmed.isNotEmpty()) { Text(stringResource(R.string.save)) } },
        dismissButton = { TextButton(onClick = onDismiss) { Text(stringResource(R.string.cancel)) } },
    )
}

/** Before the first template: what one is and where to make it. */
@Composable
private fun TemplatesEmpty() {
    val accent = Syncday.colors.accent
    Column(Modifier.fillMaxWidth().padding(horizontal = 32.dp, vertical = 48.dp), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Box(Modifier.size(76.dp).background(accent.soft, CircleShape), contentAlignment = Alignment.Center) {
            Icon(Icons.Rounded.FilterNone, null, tint = accent.base, modifier = Modifier.size(34.dp))
        }
        Text(stringResource(R.string.no_templates), style = MaterialTheme.typography.titleMedium)
        Text(stringResource(R.string.no_templates_body), color = Syncday.colors.neutrals.textSecondary, textAlign = TextAlign.Center)
    }
}
