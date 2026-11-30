package com.josh.syncday.notifications

import android.app.AlarmManager
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.domain.DefaultReminder
import com.josh.syncday.core.domain.ReminderAnchor
import com.josh.syncday.core.domain.indexMarks
import com.josh.syncday.core.focus.planFocusNotifications
import com.josh.syncday.core.groups.ScheduleGroup
import com.josh.syncday.core.habits.Habit
import com.josh.syncday.core.habits.HabitKind
import com.josh.syncday.core.habits.freePersonalHabitIds
import com.josh.syncday.core.habits.isMyHabit
import com.josh.syncday.core.habits.logsBy
import com.josh.syncday.core.habits.planHabitReminders
import com.josh.syncday.core.notifications.NotificationKind
import com.josh.syncday.core.notifications.PlannedNotification
import com.josh.syncday.core.notifications.QuietHours
import com.josh.syncday.core.notifications.ReminderWording
import com.josh.syncday.core.notifications.inQuietHours
import com.josh.syncday.core.notifications.mergePlans
import com.josh.syncday.core.notifications.planNotifications
import com.josh.syncday.core.plan.PremiumFeature
import com.josh.syncday.core.plan.isFeatureAllowed
import com.josh.syncday.core.plan.isPro
import com.josh.syncday.core.planning.planDigests
import com.josh.syncday.core.planning.planEmptyDayNudges
import com.josh.syncday.core.recurrence.DateRange
import com.josh.syncday.core.recurrence.expandRules
import com.josh.syncday.core.time.minuteOfDay
import com.josh.syncday.core.time.today
import com.josh.syncday.core.timeline.segmentsForDay
import com.josh.syncday.data.db.Tables
import com.josh.syncday.ui.habitStep
import com.josh.syncday.R
import kotlinx.coroutines.FlowPreview
import kotlinx.coroutines.flow.combine
import kotlinx.coroutines.flow.debounce
import kotlinx.coroutines.flow.launchIn
import kotlinx.coroutines.flow.onEach
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId

/**
 * Keeps the phone's alarms in step with the plan: event reminders a week
 * ahead, habit nudges, the morning and evening digests and the focus timer,
 * planned exactly as on iPhone and rewritten a moment after anything changes.
 * The server only pushes to iPhones, so on Android the phone reminds itself.
 */
class NotificationScheduler(private val container: AppContainer) {
    private val context: Context = container.app
    private val alarms = context.getSystemService(AlarmManager::class.java)
    private val state = context.getSharedPreferences("notifications", Context.MODE_PRIVATE)
    private val lock = Mutex()

    @OptIn(FlowPreview::class)
    fun start() {
        Channels.create(context)
        val inputs = listOf(
            container.queries.schedule, container.queries.habits, container.queries.habitLogs, container.queries.settings,
            container.directory, container.prefs.focus, container.session.account, container.nudges.config, container.nudges.isOn, container.nudges.texts,
        )
        combine(inputs) { }
            .debounce(1_000)
            .onEach { replan() }
            .launchIn(container.scope)
        // A force stop takes the alarms with it, so a fresh start sets them again.
        container.scope.launch { replan(force = true) }
    }

    suspend fun replan(force: Boolean = false) = lock.withLock {
        val plan = if (container.session.isSignedIn) runCatching { plan() }.getOrElse { emptyList() } else emptyList()
        val fingerprint = plan.joinToString("|") { "${it.id}@${it.fireAt.toEpochMilli()}:${it.title}:${it.body}" }.hashCode().toString()
        if (!force && fingerprint == state.getString(FINGERPRINT, null)) return@withLock
        cancelAlarms()
        val habits = container.store.live(Tables.habits).associateBy { it.id }
        plan.forEachIndexed { index, note -> schedule(index, note, habits) }
        state.edit().putInt(COUNT, plan.size).putString(FINGERPRINT, fingerprint).apply()
    }

    /** Signing out takes every reminder down with the account, and what the shown ones said. */
    fun clear() {
        cancelAlarms()
        state.edit().clear().apply()
        context.getSystemService(NotificationManager::class.java).cancelAll()
    }

    private suspend fun plan(): List<PlannedNotification> {
        val account = container.session.account.value ?: return emptyList()
        val store = container.store
        val zone = ZoneId.systemDefault()
        val now = Instant.now()
        val today = today(zone, now)
        val settings = store.get(Tables.settings, account.id)
        val quiet = QuietHours(settings?.quietHoursEnabled == true, settings?.quietHoursFrom ?: 1320, settings?.quietHoursTo ?: 480)
        val rules = store.live(Tables.rules)
        val overrides = store.live(Tables.overrides)
        val activities = store.all(Tables.activities).associateBy { it.id }
        val groups = store.live(Tables.groups)
        val words = Words(context)

        // A shift assigned to someone else is theirs to be reminded of, not mine.
        val occurrences = expandRules(rules, overrides, DateRange(today, today.plusDays(HORIZON_DAYS)))
            .filter { it.assigneeId == null || it.assigneeId == account.id }
        val events = planNotifications(
            occurrences = occurrences,
            reminders = store.live(Tables.reminders),
            activities = activities,
            defaults = settings?.defaultReminders ?: listOf(DefaultReminder(ReminderAnchor.start, -5)),
            quiet = quiet,
            zone = zone,
            now = now,
            words = words,
            wording = container.nudges.texts.value?.wording(container.language()) ?: ReminderWording.BUILT_IN,
        ).let { withinWorkHours(it, rules.associate { rule -> rule.id to rule.groupId }, groups, zone) }

        val habits = myHabits(store.live(Tables.habits), groups, account.id, account.plan)
        val habitNotes = if (habits.isEmpty()) emptyList() else planHabitReminders(
            habits = habits,
            logs = logsBy(store.live(Tables.habitLogs).filter { it.date >= today.minusDays(1) }, account.id),
            now = now, zone = zone, quiet = quiet, words = words,
        )

        val digests = if (isFeatureAllowed(account.plan, PremiumFeature.SmartPlanning) && (settings?.briefingMinute != null || settings?.reviewMinute != null)) {
            val tomorrow = today.plusDays(1)
            val upcoming = expandRules(rules, overrides, DateRange(today, tomorrow))
            planDigests(
                briefingMinute = settings.briefingMinute, reviewMinute = settings.reviewMinute,
                days = mapOf(today to segmentsForDay(upcoming, today), tomorrow to segmentsForDay(upcoming, tomorrow)),
                activities = activities, marks = indexMarks(store.live(Tables.marks)), quiet = quiet, now = now, zone = zone, words = words,
            )
        } else emptyList()

        val focus = planFocusNotifications(container.prefs.focus.value?.state?.advanced(now.toEpochMilli()), now.toEpochMilli(), words)

        // A day counts as planned by what the viewer would be reminded of, and the briefing covers its own mornings.
        val nudges = container.nudges.active?.let { nudge ->
            val dates = (0L until HORIZON_DAYS).map { today.plusDays(it) }
            val briefs = isFeatureAllowed(account.plan, PremiumFeature.SmartPlanning) && settings?.briefingMinute != null
            planEmptyDayNudges(
                nudge = nudge, days = dates.associateWith { segmentsForDay(occurrences, it) },
                briefingDates = if (briefs) setOf(today, today.plusDays(1)) else emptySet(),
                quiet = quiet, language = container.language(), now = now, zone = zone,
            )
        }.orEmpty()

        return mergePlans(
            mapOf(
                NotificationKind.event to events, NotificationKind.habit to habitNotes, NotificationKind.digest to digests,
                NotificationKind.focus to focus, NotificationKind.nudge to nudges,
            ),
        )
    }

    /** A group with working hours keeps its reminders inside them. */
    private fun withinWorkHours(notes: List<PlannedNotification>, groupOf: Map<String, String?>, groups: List<ScheduleGroup>, zone: ZoneId): List<PlannedNotification> {
        val offHours = groups.mapNotNull { group ->
            val from = group.workFrom ?: return@mapNotNull null
            val to = group.workTo ?: return@mapNotNull null
            group.id to QuietHours(true, to, from)
        }.toMap()
        return notes.filter { note ->
            val hours = note.data["ruleId"]?.let(groupOf::get)?.let(offHours::get) ?: return@filter true
            !inQuietHours(minuteOfDay(zone, note.fireAt), hours)
        }
    }

    /**
     * The viewer's own goals only. A personal goal needs the viewer's Pro, past
     * the free three; a shared one is covered by the group owner's.
     */
    private fun myHabits(all: List<Habit>, groups: List<ScheduleGroup>, viewerId: String, plan: com.josh.syncday.core.domain.Plan): List<Habit> {
        val proGroups = groups.filter { isPro(it.ownerPlan) }.map { it.id }.toSet()
        val personalAllowed = if (isFeatureAllowed(plan, PremiumFeature.Habits)) null else freePersonalHabitIds(all)
        return all.filter { habit ->
            isMyHabit(habit, viewerId) && when (val group = habit.groupId) {
                null -> personalAllowed?.contains(habit.id) ?: true
                else -> group in proGroups
            }
        }
    }

    private fun schedule(index: Int, note: PlannedNotification, habits: Map<String, Habit>) {
        val intent = Intent(context, AlarmReceiver::class.java).putExtras(Payload.of(note, actionLabel(note, habits)))
        val pending = PendingIntent.getBroadcast(context, REQUEST_BASE + index, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val at = note.fireAt.toEpochMilli()
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms()) {
            alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending)
        } else {
            alarms.setWindow(AlarmManager.RTC_WAKEUP, at, WINDOW_MS, pending)
        }
    }

    private fun actionLabel(note: PlannedNotification, habits: Map<String, Habit>): String? = when (note.kind) {
        NotificationKind.habit -> habits[note.data["habitId"]]?.let { habit ->
            if (habit.kind == HabitKind.check) context.getString(R.string.done) else context.habitStep(habit.step, habit.unit)
        }
        NotificationKind.digest -> note.action?.let { context.getString(R.string.carry_unfinished) }
        else -> null
    }

    private fun cancelAlarms() {
        val count = maxOf(state.getInt(COUNT, 0), CANCEL_FLOOR)
        for (index in 0 until count) {
            val intent = Intent(context, AlarmReceiver::class.java)
            PendingIntent.getBroadcast(context, REQUEST_BASE + index, intent, PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE)
                ?.let { alarms.cancel(it); it.cancel() }
        }
    }

    companion object {
        private const val HORIZON_DAYS = 7L
        private const val REQUEST_BASE = 4_000
        private const val CANCEL_FLOOR = 64
        private const val WINDOW_MS = 60_000L
        private const val COUNT = "count"
        private const val FINGERPRINT = "fingerprint"
    }
}

/** The date a notification is about, if it names one. */
internal fun PlannedNotification.day(): LocalDate? = data["date"]?.let { runCatching { LocalDate.parse(it) }.getOrNull() }
