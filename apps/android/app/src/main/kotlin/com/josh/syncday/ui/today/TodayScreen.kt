package com.josh.syncday.ui.today

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.LargeTopAppBar
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.josh.syncday.R
import com.josh.syncday.app.AppContainer
import com.josh.syncday.core.domain.DaySegment
import com.josh.syncday.core.domain.MarkOutcome
import com.josh.syncday.core.domain.markOf
import com.josh.syncday.core.groups.canEditShared
import com.josh.syncday.core.groups.summarizeRsvp
import com.josh.syncday.core.timeline.Scope
import com.josh.syncday.calendar.CalendarFeed
import com.josh.syncday.core.time.toInstant
import androidx.compose.runtime.produceState
import androidx.lifecycle.compose.LifecycleResumeEffect
import com.josh.syncday.core.timeline.TimelineItem
import com.josh.syncday.core.timeline.buildDayTimeline
import com.josh.syncday.core.timeline.buildNowSnapshot
import com.josh.syncday.core.timeline.completionOf
import com.josh.syncday.core.timeline.inScope
import com.josh.syncday.core.timeline.isDayComplete
import com.josh.syncday.core.timeline.resolveScope
import com.josh.syncday.core.timeline.scopeTarget
import com.josh.syncday.core.timeline.segmentProgress
import com.josh.syncday.data.query.Directory
import com.josh.syncday.data.query.Schedule
import com.josh.syncday.ui.components.FittingText
import com.josh.syncday.ui.dayTitle
import com.josh.syncday.ui.dayTitleShortMonth
import com.josh.syncday.ui.shortDayTitle
import com.josh.syncday.ui.main.Nav
import com.josh.syncday.ui.habits.HabitsSection
import com.josh.syncday.ui.planning.RolloverBanner
import com.josh.syncday.ui.planning.fillableGap
import com.josh.syncday.core.planning.unfinishedOn
import com.josh.syncday.core.plan.PremiumFeature
import com.josh.syncday.core.plan.isFeatureAllowed
import com.josh.syncday.notifications.PinnedEvent
import kotlinx.coroutines.launch
import java.time.LocalDate

/**
 * The day as a list: the week, what is on now, then every plan with the free
 * time between. Follows today until the person picks another day.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TodayScreen(container: AppContainer, nav: Nav) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val moment by container.clock.moment.collectAsState()
    val schedule by container.queries.schedule.collectAsState()
    val directory by container.directory.collectAsState()
    val storedScope by container.prefs.scope.collectAsState()
    val notes by container.queries.notes.collectAsState()
    val seenUntil by container.prefs.notesSeenUntil.collectAsState()
    var picked by rememberSaveable { mutableStateOf<String?>(null) }
    val date = picked?.let(LocalDate::parse) ?: moment.date
    val isToday = date == moment.date
    LifecycleResumeEffect(Unit) {
        container.calendar.bump()
        onPauseOrDispose { }
    }
    val viewScope = resolveScope(storedScope, directory.groups.map { it.group.id })
    var menuFor by remember { mutableStateOf<String?>(null) }
    var deleting by remember { mutableStateOf<DaySegment?>(null) }
    var locked by remember { mutableStateOf<Int?>(null) }
    var rolling by remember { mutableStateOf(false) }
    val rolloverDismissed by container.prefs.rolloverDismissed.collectAsState()
    val calendarOn by container.calendar.isOn.collectAsState()
    val calendarRevision by container.calendar.revision.collectAsState()
    val calendarDay by produceState(CalendarFeed.Day(), date, calendarOn, calendarRevision) { value = container.calendar.day(date) }
    val pinned by container.live.pinned.collectAsState()
    val account by container.session.account.collectAsState()
    val plan = account?.plan ?: com.josh.syncday.core.domain.Plan.free
    val templatesAllowed = isFeatureAllowed(plan, PremiumFeature.DayTemplates)
    val smart = isFeatureAllowed(plan, PremiumFeature.SmartPlanning)
    val bar = TopAppBarDefaults.exitUntilCollapsedScrollBehavior()

    fun select(day: LocalDate) { picked = if (day == moment.date) null else day.toString() }
    val slide = rememberDaySlide(date, ::select)

    Scaffold(
        modifier = Modifier.nestedScroll(bar.nestedScrollConnection),
        topBar = {
            LargeTopAppBar(
                title = {
                    if (isToday) Text(stringResource(R.string.today), maxLines = 1)
                    else FittingText(listOf(dayTitle(date), dayTitleShortMonth(date), shortDayTitle(date)))
                },
                actions = {
                    if (!isToday) TextButton(onClick = { picked = null }) { Text(stringResource(R.string.today)) }
                    TemplatesMenu(
                        onUse = { if (templatesAllowed) nav.templates(date) else locked = R.string.templates_pro },
                        onSave = { if (templatesAllowed) nav.saveTemplate(date) else locked = R.string.templates_pro },
                    )
                },
                scrollBehavior = bar,
                colors = TopAppBarDefaults.topAppBarColors(containerColor = MaterialTheme.colorScheme.background, scrolledContainerColor = MaterialTheme.colorScheme.surfaceContainer),
            )
        },
        floatingActionButton = {
            FloatingActionButton(onClick = { nav.newEvent(date, groupId = scopeTarget(viewScope)) }) {
                Icon(Icons.Rounded.Add, stringResource(R.string.new_event))
            }
        },
    ) { padding ->
        val data = schedule
        if (data == null) {
            Box(Modifier.fillMaxSize().padding(padding))
            return@Scaffold
        }
        val day = remember(data, date) { data.day(date) }
        val visible = remember(day, viewScope) { day.segments.filter { inScope(it, viewScope) } }
        // The phone's calendar is the viewer's own, so a single group's view leaves it out.
        val events = if (viewScope is Scope.Group) CalendarFeed.Day() else calendarDay
        val items = remember(visible, events) { buildDayTimeline(visible, events.timed) }
        val now = remember(data, moment, viewScope, isToday) {
            if (!isToday) null else {
                // A block running past midnight is already on today; its tail tomorrow is not what comes next.
                val shown = day.segments.map { it.occurrenceKey }.toSet()
                val tomorrow = data.day(date.plusDays(1)).segments.filterNot { it.continuesFromPrevDay && it.occurrenceKey in shown }
                buildNowSnapshot((day.segments + tomorrow).filter { inScope(it, viewScope) }, moment)
            }
        }
        val complete = remember(visible, data.marks) { isDayComplete(completionOf(visible, data.marks)) }
        val announcement = notes.filter { !directory.isViewer(it.authorId) && it.createdAt > seenUntil }.maxByOrNull { it.createdAt }

        LazyColumn(
            Modifier.fillMaxSize().daySwiping(slide),
            contentPadding = PaddingValues(top = padding.calculateTopPadding() + 4.dp, bottom = 104.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            if (directory.groups.isNotEmpty()) {
                item("scope") { ScopeChips(viewScope, directory.groups) { container.prefs.setScope(it.raw) } }
            }
            item("week") { WeekStrip(date, moment.date, ::select) }
            if (isToday && announcement != null) {
                item("note") {
                    val from = context.getString(R.string.from_author_group, directory.name(announcement.authorId) ?: context.getString(R.string.someone), directory.groupName(announcement.groupId) ?: "")
                    Box(Modifier.slidesWithDay(slide)) {
                        AnnouncementBanner(announcement.text, from) { container.prefs.setNotesSeenUntil(announcement.createdAt) }
                    }
                }
            }
            val yesterday = date.minusDays(1)
            val unfinished = if (isToday && smart && rolloverDismissed != yesterday.toString()) {
                unfinishedOn(data.day(yesterday).segments, data.marks)
            } else emptyList()
            if (unfinished.isNotEmpty()) {
                item("rollover") {
                    Box(Modifier.slidesWithDay(slide)) {
                        RolloverBanner(unfinished.size, rolling, onMove = {
                            rolling = true
                            scope.launch {
                                container.planning.carryOver(yesterday, date, moment)
                                rolling = false
                            }
                        }, onDismiss = { container.prefs.dismissRollover(yesterday.toString()) })
                    }
                }
            }
            if (now != null) {
                item("now") {
                    Box(Modifier.padding(horizontal = 16.dp).slidesWithDay(slide)) {
                        NowCard(
                            now = now, moment = moment,
                            activityOf = { data.activity(it) },
                            titleOf = { titleOf(it, data, context) },
                            dayComplete = complete,
                            onOpen = { nav.event(it.ruleId, it.occurrenceDate) },
                            onDone = { segment -> scope.launch { container.marks.mark(segment.ruleId, segment.occurrenceDate, MarkOutcome.done) } },
                            onFocus = { nav.focus(it.ruleId, it.activityId, titleOf(it, data, context), endsAtMillis(it)) },
                            onPick = { nav.event(it.ruleId, it.occurrenceDate) },
                            pinned = { pinned == "${it.ruleId}|${it.occurrenceDate}" },
                            onPin = { segment ->
                                if (!isFeatureAllowed(plan, PremiumFeature.LiveActivity)) locked = R.string.live_pro
                                else container.live.toggle(PinnedEvent(segment.ruleId, segment.occurrenceDate, titleOf(segment, data, context), segment.startMinute, segment.endMinute))
                            },
                        )
                    }
                }
            }
            if (isToday) item("habits") { Box(Modifier.slidesWithDay(slide)) { HabitsSection(container, nav, moment.date) } }
            if (events.allDay.isNotEmpty()) item("allday") { Box(Modifier.slidesWithDay(slide)) { AllDayStrip(events.allDay) } }
            if (visible.isEmpty() && events.timed.isEmpty()) item("empty") { Box(Modifier.slidesWithDay(slide)) { EmptyDay() } }
            items(items, key = { it.key }) { item ->
                Box(Modifier.padding(horizontal = 16.dp).animateItem().slidesWithDay(slide)) {
                    when (item) {
                        is TimelineItem.Free -> {
                            val fillable = fillableGap(item.gap, date, moment)
                            GapRow(
                                item.gap, showFill = fillable != null,
                                onPlan = { nav.newEvent(date, item.gap.startMinute, item.gap.endMinute, scopeTarget(viewScope)) },
                                onFill = { fillable?.let { gap -> if (smart) nav.fillGap(date, gap.startMinute, gap.endMinute, scopeTarget(viewScope)) else locked = R.string.smart_pro } },
                            )
                        }
                        is TimelineItem.Calendar -> CalendarEventRow(item.block, item.block.startsAt.toEpochMilli() < toInstant(date, 0, java.time.ZoneId.systemDefault()).toEpochMilli()) {
                            nav.newEvent(date, item.block.endMinute, groupId = scopeTarget(viewScope))
                        }
                        is TimelineItem.Segment -> SegmentRow(
                            item.segment, data, directory, viewScope, moment.date, moment, isToday,
                            menuOpen = menuFor == item.segment.key,
                            onMenu = { menuFor = if (it) item.segment.key else null },
                            nav = nav, container = container, onDelete = { deleting = it },
                        )
                    }
                }
            }
        }
    }
    deleting?.let { segment -> DeleteEventDialog(container, segment, schedule) { deleting = null } }
    locked?.let { message -> com.josh.syncday.ui.habits.ProDialog(stringResource(message)) { locked = null } }
}

@Composable
private fun SegmentRow(
    segment: DaySegment, data: Schedule, directory: Directory, viewScope: Scope, today: LocalDate,
    moment: com.josh.syncday.core.timeline.Moment, isToday: Boolean, menuOpen: Boolean, onMenu: (Boolean) -> Unit,
    nav: Nav, container: AppContainer, onDelete: (DaySegment) -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val activity = data.activity(segment.activityId)
    val mark = data.marks.markOf(segment.ruleId, segment.occurrenceDate)
    val reached = segment.occurrenceDate <= today
    val rule = data.rulesById[segment.ruleId]
    val viewerId = directory.viewerId ?: ""
    val canEdit = rule != null && canEditShared(rule, viewerId, directory.access)
    val running = isToday && moment.minute >= segment.startMinute && moment.minute < segment.endMinute && segment.date == moment.date
    val group = directory.group(segment.groupId)
    val hideGroup = viewScope is Scope.Group
    val people = CardPeople(
        groupName = if (hideGroup) null else group?.group?.name,
        groupColor = if (hideGroup) null else group?.colour,
        authorName = segment.authorId?.takeIf { !directory.isViewer(it) && segment.groupId != null }?.let { directory.firstName(it) },
        assignee = segment.assigneeId?.let { if (directory.isViewer(it)) context.getString(R.string.for_you) else context.getString(R.string.for_person, directory.firstName(it) ?: context.getString(R.string.someone)) },
        going = if (segment.groupId != null) summarizeRsvp(data.responses, segment.ruleId, segment.occurrenceDate, directory.viewerId).first.going.size else 0,
    )
    val checklist = data.checklist.filter { it.ruleId == segment.ruleId && it.occurrenceDate == rule?.detailsScope(segment.occurrenceDate) }
        .sortedWith(compareBy({ it.sortOrder }, { it.createdAt }))
    EventRow(
        segment = segment,
        activity = activity,
        checklist = checklist,
        conflictText = conflictText(segment, data, directory, context),
        people = people,
        mark = mark,
        nowProgress = if (running) segmentProgress(segment, moment).toFloat() else null,
        onOpen = { nav.event(segment.ruleId, segment.occurrenceDate) },
        onLongPress = { onMenu(true) },
        onToggleDone = if (reached) ({
            scope.launch {
                if (mark == MarkOutcome.done) container.marks.clear(segment.ruleId, segment.occurrenceDate)
                else container.marks.mark(segment.ruleId, segment.occurrenceDate, MarkOutcome.done)
            }
        }) else null,
        menu = {
            EventMenu(
                expanded = menuOpen, onDismiss = { onMenu(false) }, reached = reached, mark = mark, canEdit = canEdit,
                repeats = rule?.freq != com.josh.syncday.core.domain.Frequency.none,
                onMark = { outcome -> scope.launch { if (outcome == null) container.marks.clear(segment.ruleId, segment.occurrenceDate) else container.marks.mark(segment.ruleId, segment.occurrenceDate, outcome) } },
                onEdit = { nav.editEvent(segment.ruleId, segment.occurrenceDate) },
                onDuplicate = { scope.launch { container.events.duplicate(segment.ruleId, segment.occurrenceDate, segment.startMinute, segment.endMinute - segment.startMinute, segment.activityId, segment.title, segment.priority) } },
                onSkipDay = { scope.launch { container.events.cancelOccurrence(segment.ruleId, segment.occurrenceDate) } },
                onDelete = { onDelete(segment) },
            )
        },
    )
}

fun titleOf(segment: DaySegment, data: Schedule, context: android.content.Context): String =
    segment.title ?: data.activity(segment.activityId)?.name ?: context.getString(R.string.untitled)

/** "Overlaps with Gym", with the group or how many more when it matters. */
private fun conflictText(segment: DaySegment, data: Schedule, directory: Directory, context: android.content.Context): String? {
    val others = data.day(segment.date).conflicts[segment.key].orEmpty()
    val first = others.firstOrNull() ?: return null
    val title = titleOf(first, data, context)
    if (others.size > 1) return context.resources.getQuantityString(R.plurals.overlaps_more, others.size - 1, title, others.size - 1)
    val group = first.groupId?.takeIf { it != segment.groupId }?.let(directory::groupName)
    return if (group != null) context.getString(R.string.overlaps_with_group, title, group) else context.getString(R.string.overlaps_with, title)
}

/** When an occurrence ends, as wall-clock milliseconds, for the focus timer's "until" option. */
fun endsAtMillis(segment: DaySegment): Long =
    com.josh.syncday.core.time.toInstant(segment.date, segment.endMinute, java.time.ZoneId.systemDefault()).toEpochMilli()
