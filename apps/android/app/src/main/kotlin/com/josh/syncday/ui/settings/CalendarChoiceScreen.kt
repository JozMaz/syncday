package com.josh.syncday.ui.settings

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.calendar.CalendarFeed
import com.josh.syncday.ui.components.Section
import com.josh.syncday.ui.main.Nav
import com.josh.syncday.ui.theme.Syncday

/** Which of the phone's calendars show in Today, by account, each shown or hidden with a tap. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CalendarChoiceScreen(container: AppContainer, nav: Nav) {
    val feed = container.calendar
    val revision by feed.revision.collectAsState()
    val choices by produceState(emptyList<CalendarFeed.Choice>(), revision) { value = feed.choices() }
    val accounts = choices.groupBy { it.account }

    Scaffold(
        topBar = {
            TopAppBar(
                title = { Text(stringResource(R.string.calendars_title)) },
                navigationIcon = { IconButton(onClick = { nav.back() }) { Icon(Icons.AutoMirrored.Rounded.ArrowBack, stringResource(R.string.back)) } },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background),
            )
        },
    ) { padding ->
        Column(Modifier.fillMaxSize().padding(padding).verticalScroll(rememberScrollState()).padding(vertical = 8.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
            if (choices.isEmpty()) Text(stringResource(R.string.no_calendars), color = Syncday.colors.neutrals.textSecondary, modifier = Modifier.padding(horizontal = 20.dp))
            accounts.forEach { (account, list) ->
                Section(account.ifEmpty { stringResource(R.string.on_this_phone) }) {
                    list.forEach { choice ->
                        val tint = Color(choice.color)
                        Row(Modifier.fillMaxWidth().clickable { feed.setShown(choice.id, !choice.isShown) }, verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                            Box(Modifier.size(12.dp).background(tint, CircleShape))
                            Text(choice.title, modifier = Modifier.weight(1f))
                            Checkbox(choice.isShown, { feed.setShown(choice.id, it) }, colors = CheckboxDefaults.colors(checkedColor = tint))
                        }
                    }
                }
            }
        }
    }
}
