package com.josh.syncday.ui.settings

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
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
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.domain.ColorKey
import com.josh.syncday.core.domain.ThemeId
import com.josh.syncday.core.domain.ThemeMode
import com.josh.syncday.core.plan.isAccentLocked
import com.josh.syncday.core.plan.isPro
import com.josh.syncday.ui.components.ColorSwatches
import com.josh.syncday.ui.components.ProBadge
import com.josh.syncday.ui.components.SectionLabel
import com.josh.syncday.ui.main.Nav
import com.josh.syncday.ui.theme.Syncday
import com.josh.syncday.ui.theme.ramp
import com.josh.syncday.ui.theme.themeDefinition
import kotlinx.coroutines.launch

/** Light or dark, the theme and the accent: synced, so every device looks the same. */
@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun AppearanceScreen(container: AppContainer, nav: Nav) {
    val scope = rememberCoroutineScope()
    val account by container.session.account.collectAsState()
    val settingsRows by container.queries.settings.collectAsState()
    val viewer = account ?: return
    val settings = settingsRows.firstOrNull { it.id == viewer.id }
    val pro = isPro(viewer.plan)
    val dark = Syncday.colors.dark
    fun update(change: (com.josh.syncday.core.domain.UserSettings) -> com.josh.syncday.core.domain.UserSettings) =
        scope.launch { container.settings.update(viewer.id, change) }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(stringResource(R.string.appearance)) },
                navigationIcon = { IconButton(onClick = { nav.back() }) { Icon(Icons.AutoMirrored.Rounded.ArrowBack, stringResource(R.string.back)) } },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background),
            )
        },
    ) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(horizontal = 16.dp)) {
            SectionLabel(stringResource(R.string.mode), Modifier.padding(start = 0.dp))
            SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
                ThemeMode.entries.forEachIndexed { index, mode ->
                    SegmentedButton(
                        selected = (settings?.themeMode ?: ThemeMode.system) == mode,
                        onClick = { update { it.copy(themeMode = mode) } },
                        shape = SegmentedButtonDefaults.itemShape(index, ThemeMode.entries.size),
                    ) { Text(stringResource(when (mode) { ThemeMode.system -> R.string.system; ThemeMode.light -> R.string.light; ThemeMode.dark -> R.string.dark })) }
                }
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                SectionLabel(stringResource(R.string.theme), Modifier.padding(start = 0.dp))
                if (!pro) ProBadge(Modifier.padding(top = 12.dp))
            }
            FlowRow(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                ThemeId.entries.forEach { id ->
                    val chosen = (if (pro) settings?.themeId else ThemeId.default) ?: ThemeId.default
                    ThemeCard(id, selected = chosen == id, locked = !pro && id != ThemeId.default, dark = dark) {
                        val definition = themeDefinition(id)
                        update { it.copy(themeId = id, accentLight = definition.accentLight, accentDark = definition.accentDark) }
                    }
                }
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                SectionLabel(stringResource(R.string.accent_colour), Modifier.padding(start = 0.dp))
                if (!pro) ProBadge(Modifier.padding(top = 12.dp))
            }
            ColorSwatches(
                selected = Syncday.colors.accentKey,
                colors = ColorKey.accents,
                locked = { isAccentLocked(it, dark, viewer.plan) },
            ) { key -> update { it.copy(accentLight = key, accentDark = key) } }
            if (!pro) {
                Spacer(Modifier.height(12.dp))
                Text(stringResource(R.string.more_with_pro), style = MaterialTheme.typography.bodySmall, color = Syncday.colors.neutrals.textSecondary)
            }
            Spacer(Modifier.height(32.dp))
        }
    }
}

@Composable
private fun ThemeCard(id: ThemeId, selected: Boolean, locked: Boolean, dark: Boolean, onClick: () -> Unit) {
    val definition = themeDefinition(id)
    val neutrals = if (dark) definition.dark else definition.light
    val accent = ramp(if (dark) definition.accentDark else definition.accentLight, dark)
    Surface(
        onClick = onClick,
        enabled = !locked,
        shape = RoundedCornerShape(18.dp),
        color = neutrals.bg,
        border = BorderStroke(if (selected) 3.dp else 1.dp, if (selected) Syncday.colors.accent.base else Syncday.colors.neutrals.separator),
        modifier = Modifier.width(104.dp),
    ) {
        Column(Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Box(Modifier.fillMaxWidth().height(14.dp).clip(RoundedCornerShape(6.dp)).background(neutrals.surface))
            Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                Box(Modifier.size(14.dp).clip(CircleShape).background(accent.base))
                Box(Modifier.weight(1f).height(14.dp).clip(RoundedCornerShape(6.dp)).background(accent.soft))
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(
                    stringResource(when (id) { ThemeId.default -> R.string.theme_classic; ThemeId.midnight -> R.string.theme_midnight; ThemeId.paper -> R.string.theme_paper; ThemeId.forest -> R.string.theme_forest; ThemeId.rose -> R.string.theme_rose }),
                    style = MaterialTheme.typography.labelMedium, color = neutrals.text, modifier = Modifier.weight(1f),
                )
                if (locked) Icon(Icons.Rounded.Lock, null, tint = neutrals.textTertiary, modifier = Modifier.size(12.dp))
            }
        }
    }
}
