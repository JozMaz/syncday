package com.josh.syncday.app

import android.content.Context
import com.josh.syncday.BuildConfig
import com.josh.syncday.core.domain.ActivityPreset
import com.josh.syncday.data.api.ApiClient
import com.josh.syncday.data.api.GroupEndpoints
import com.josh.syncday.data.auth.AuthService
import com.josh.syncday.data.auth.SecureStore
import com.josh.syncday.data.auth.Session
import com.josh.syncday.data.db.AppDatabase
import com.josh.syncday.data.db.Store
import com.josh.syncday.data.query.Queries
import com.josh.syncday.data.query.directoryFlow
import com.josh.syncday.data.repo.ActivityRepository
import com.josh.syncday.data.repo.ChecklistRepository
import com.josh.syncday.data.repo.ClubRepository
import com.josh.syncday.data.repo.EventRepository
import com.josh.syncday.data.repo.FocusRepository
import com.josh.syncday.data.repo.PlanningRepository
import com.josh.syncday.notifications.NotificationScheduler
import com.josh.syncday.data.repo.HabitRepository
import com.josh.syncday.data.repo.MarkRepository
import com.josh.syncday.data.repo.SettingsRepository
import com.josh.syncday.data.sync.SyncEngine
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.launch
import java.util.Locale

/** Everything the app is made of, built once per process. */
class AppContainer(context: Context) {
    val app: Context = context.applicationContext
    val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)

    val database = AppDatabase.open(app)
    val store = Store(database)
    val session = Session(app, SecureStore(app))
    val prefs = Prefs(app)
    val clock = Clock(scope)

    val api: ApiClient = ApiClient(BuildConfig.API_URL, session, ::language, clientHeaders()) { scope.launch { sync.wipe() } }
    val sync: SyncEngine = SyncEngine(store, api, session) { preset -> presetName(preset) }
    val auth = AuthService(api, session, adopt = { sync.adopt(it) }, signedOut = { onSignedOut() })
    val groupsApi = GroupEndpoints(api)

    val activities = ActivityRepository(store)
    val events = EventRepository(store, activities)
    val marks = MarkRepository(store)
    val checklist = ChecklistRepository(store)
    val club = ClubRepository(store)
    val habits = HabitRepository(store)
    val settings = SettingsRepository(store)
    val focus = FocusRepository(store)
    val planning = PlanningRepository(store, marks, activities)
    val templates = com.josh.syncday.data.repo.TemplateRepository(store)

    val queries = Queries(store, scope)
    val directory = directoryFlow(store, session.account).stateIn(scope, SharingStarted.Eagerly, com.josh.syncday.data.query.Directory.Empty)
    val coordinator = SyncCoordinator(this)
    val links = Links()
    val nudges = Nudges(this)
    val notifications = NotificationScheduler(this)
    val live = com.josh.syncday.notifications.LiveUpdates(this)
    val widgets = com.josh.syncday.widgets.WidgetUpdater(this)
    val calendar = com.josh.syncday.calendar.CalendarFeed(app)

    private suspend fun onSignedOut() {
        notifications.clear()
        live.clear()
        sync.wipe()
        prefs.clear()
    }

    /** The language the server should answer in: one of those the app speaks, else English. */
    fun language(): String = Locale.getDefault().language.takeIf { it in setOf("en", "cs", "pl") } ?: "en"

    private fun presetName(preset: ActivityPreset): String {
        val id = app.resources.getIdentifier("preset_${preset.key.lowercase()}", "string", app.packageName)
        return if (id != 0) app.getString(id) else preset.name
    }
}
