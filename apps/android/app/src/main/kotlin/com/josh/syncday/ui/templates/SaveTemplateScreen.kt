package com.josh.syncday.ui.templates

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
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
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardCapitalization
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.auth.TextLimit
import com.josh.syncday.core.auth.clipped
import com.josh.syncday.core.domain.Activity
import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.core.templates.DAY_TEMPLATE_ITEM_LIMIT
import com.josh.syncday.core.time.formatMinutes
import com.josh.syncday.core.timeline.inScope
import com.josh.syncday.core.timeline.resolveScope
import com.josh.syncday.ui.components.Section
import com.josh.syncday.ui.main.Nav
import com.josh.syncday.ui.root.FormField
import com.josh.syncday.ui.theme.MonoDigits
import com.josh.syncday.ui.theme.Syncday
import com.josh.syncday.ui.theme.symbolIcon
import com.josh.syncday.ui.weekdayLong
import kotlinx.coroutines.launch
import java.time.LocalDate

/** Saves the plans of the day on screen, as the chosen scope shows them, as a template to lay onto other days. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun SaveTemplateScreen(container: AppContainer, nav: Nav, date: LocalDate) {
    val scope = rememberCoroutineScope()
    val haptics = LocalHapticFeedback.current
    val schedule by container.queries.schedule.collectAsState()
    val directory by container.directory.collectAsState()
    val stored by container.prefs.scope.collectAsState()
    val weekday = weekdayLong(date).replaceFirstChar { it.uppercase() }
    var name by remember { mutableStateOf(weekday) }
    val viewScope = resolveScope(stored, directory.groups.map { it.group.id })
    // A plan begun the day before, such as last night's sleep, belongs to that day's template.
    val plans = remember(schedule, date, viewScope) {
        schedule?.day(date)?.segments.orEmpty().filter { inScope(it, viewScope) && !it.continuesFromPrevDay }
    }
    val trimmed = name.trim()

    fun save() {
        val ids = plans.map { it.ruleId }.toSet()
        scope.launch {
            container.templates.save(trimmed, date, ids)
            haptics.performHapticFeedback(HapticFeedbackType.Confirm)
            nav.back()
        }
    }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(stringResource(R.string.save_as_template)) },
                navigationIcon = { IconButton(onClick = { nav.back() }) { Icon(Icons.Rounded.Close, stringResource(R.string.cancel)) } },
                actions = { TextButton(onClick = ::save, enabled = trimmed.isNotEmpty() && plans.isNotEmpty()) { Text(stringResource(R.string.save)) } },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background),
            )
        },
    ) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).imePadding().verticalScroll(rememberScrollState()).padding(vertical = 8.dp), verticalArrangement = Arrangement.spacedBy(20.dp)) {
            FormField(
                name, { name = it.clipped(TextLimit.NAME) }, stringResource(R.string.name), Modifier.fillMaxWidth().padding(horizontal = 16.dp),
                placeholder = stringResource(R.string.template_name_hint), capitalization = KeyboardCapitalization.Sentences, imeAction = ImeAction.Done,
            )
            Section(stringResource(R.string.plans_title), footer = stringResource(R.string.template_footer)) {
                if (plans.isEmpty()) Text(stringResource(R.string.nothing_planned_day), color = Syncday.colors.neutrals.textSecondary)
                plans.take(DAY_TEMPLATE_ITEM_LIMIT).forEach { plan ->
                    val activity = schedule?.activity(plan.activityId)
                    // The whole plan, past midnight too, as the template will keep it.
                    val duration = if (plan.continuesToNextDay) schedule?.rulesById?.get(plan.ruleId)?.durationMin ?: plan.durationMin else plan.durationMin
                    PlanRow(plan.title ?: activity?.name ?: "", activity, plan.startMinute, duration)
                }
            }
        }
    }
}

/** One plan in a template: its activity's colour and symbol, name and hours. */
@Composable
fun PlanRow(title: String, activity: Activity?, startMinute: Int, durationMin: Int) {
    val ramp = Syncday.colors.ramp(activity?.color ?: ColorKey.graphite)
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        Box(Modifier.size(30.dp).background(ramp.soft, RoundedCornerShape(8.dp)), contentAlignment = Alignment.Center) {
            Icon(symbolIcon(activity?.symbol ?: "circle"), null, tint = ramp.text, modifier = Modifier.size(16.dp))
        }
        Text(title, maxLines = 1, overflow = TextOverflow.Ellipsis, modifier = Modifier.weight(1f))
        Text("${formatMinutes(startMinute)} – ${formatMinutes(startMinute + durationMin)}", style = MonoDigits, color = Syncday.colors.neutrals.textSecondary)
    }
}
