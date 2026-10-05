import SyncdayCore
import Foundation

/// An event as the editor holds it until Save: the rule's fields plus its
/// reminders. A one-off is simply `freq: .none`.
public struct EventDraft: Hashable, Sendable {
    public var activityId: Id
    public var title: String
    public var startMinute: Minutes
    public var durationMin: DurationMinutes
    public var freq: Frequency
    public var interval: Int
    public var byWeekday: WeekdayMask?
    public var startDate: LocalDate
    public var untilDate: LocalDate?
    public var priority: Priority
    /// Nil keeps the event personal; a group id shares it with that group.
    public var groupId: Id?
    /// One member of the group the event is for; nil means everyone in it.
    public var assigneeId: Id?
    public var reminders: [ReminderSpec]

    public init(
        activityId: Id, title: String = "", startMinute: Minutes = 540, durationMin: DurationMinutes = 60,
        freq: Frequency = .none, interval: Int = 1, byWeekday: WeekdayMask? = nil, startDate: LocalDate,
        untilDate: LocalDate? = nil, priority: Priority = .none, groupId: Id? = nil, assigneeId: Id? = nil,
        reminders: [ReminderSpec] = []
    ) {
        self.activityId = activityId
        self.title = title
        self.startMinute = startMinute
        self.durationMin = durationMin
        self.freq = freq
        self.interval = interval
        self.byWeekday = byWeekday
        self.startDate = startDate
        self.untilDate = untilDate
        self.priority = priority
        self.groupId = groupId
        self.assigneeId = assigneeId
        self.reminders = reminders
    }

    /// The rule as it is, shown with what `occurrence` changed on its day.
    init(_ rule: ScheduleRule, occurrence: Occurrence?, reminders: [ReminderSpec]) {
        self.init(
            activityId: occurrence?.activityId ?? rule.activityId, title: occurrence?.title ?? rule.title ?? "",
            startMinute: occurrence?.startMinute ?? rule.startMinute,
            durationMin: occurrence?.durationMin ?? rule.durationMin, freq: rule.freq, interval: rule.interval,
            byWeekday: rule.byWeekday, startDate: rule.startDate, untilDate: rule.untilDate,
            priority: occurrence?.priority ?? rule.priority, groupId: rule.groupId, assigneeId: rule.assigneeId,
            reminders: reminders
        )
    }

    public var repeats: Bool { freq != .none }

    public var canSave: Bool { !activityId.isEmpty && durationMin > 0 }

    /// Wraps past midnight, the way the time picker shows it.
    public var endMinute: Minutes { (startMinute + durationMin) % minutesPerDay }

    /// An end before the start means the block runs past midnight.
    public mutating func setEnd(_ endMinute: Minutes) {
        let span = endMinute - startMinute
        durationMin = span > 0 ? span : span + minutesPerDay
    }

    public var repeatChoice: RepeatChoice {
        get { RepeatChoice(freq: freq, byWeekday: byWeekday) }
        set {
            freq = newValue.freq
            byWeekday = newValue.byWeekday
        }
    }

    var trimmedTitle: String? { title.trimmedOrNil }
}

/// One copy of an event's note and checklist: the series' or a single day's.
public struct DetailsLayer: Hashable, Sendable {
    public var notes: String
    public var checklist: [ChecklistDraft]

    public init(notes: String = "", checklist: [ChecklistDraft] = []) {
        self.notes = notes
        self.checklist = checklist
    }
}

/// Both layers are held at once so flipping the scope reveals the other one
/// rather than overwriting what is already there.
public struct EventDetailsDraft: Hashable, Sendable {
    public var scope: DetailScope
    public var series: DetailsLayer
    public var day: DetailsLayer

    public init(scope: DetailScope = .series, series: DetailsLayer = DetailsLayer(), day: DetailsLayer = DetailsLayer()) {
        self.scope = scope
        self.series = series
        self.day = day
    }

    /// A one-off has a single day, so it always edits the series layer.
    public func editedScope(_ freq: Frequency) -> DetailScope {
        freq == .none ? .series : scope
    }

    public subscript(scope: DetailScope) -> DetailsLayer {
        get { scope == .series ? series : day }
        set { if scope == .series { series = newValue } else { day = newValue } }
    }
}

/// Which part of a repeating event a change applies to.
public enum EditScope: Hashable, Sendable {
    case occurrence, series
}

/// An existing event, loaded for the editor.
public struct EventEdit: Hashable, Sendable {
    /// As stored, for the permission check.
    public var rule: ScheduleRule
    public var draft: EventDraft
    public var details: EventDetailsDraft
}

extension String {
    var trimmedOrNil: String? {
        let trimmed = trimmingCharacters(in: .whitespacesAndNewlines)
        return trimmed.isEmpty ? nil : trimmed
    }
}
