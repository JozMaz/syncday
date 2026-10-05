/// A single materialised instance of a rule, before being clipped to a day.
public struct Occurrence: Hashable, Sendable {
    public var key: String
    public var ruleId: Id
    public var activityId: Id
    public var date: LocalDate
    public var startMinute: Minutes
    public var durationMin: DurationMinutes
    public var title: String?
    public var notes: String?
    public var priority: Priority
    public var isOverridden: Bool
    public var groupId: Id?
    public var authorId: Id?
    public var assigneeId: Id?

    public init(
        key: String, ruleId: Id, activityId: Id, date: LocalDate, startMinute: Minutes,
        durationMin: DurationMinutes, title: String? = nil, notes: String? = nil,
        priority: Priority = .none, isOverridden: Bool = false, groupId: Id? = nil,
        authorId: Id? = nil, assigneeId: Id? = nil
    ) {
        self.key = key
        self.ruleId = ruleId
        self.activityId = activityId
        self.date = date
        self.startMinute = startMinute
        self.durationMin = durationMin
        self.title = title
        self.notes = notes
        self.priority = priority
        self.isOverridden = isOverridden
        self.groupId = groupId
        self.authorId = authorId
        self.assigneeId = assigneeId
    }
}

/// An occurrence clipped to one calendar day, ready to render.
public struct DaySegment: Identifiable, Hashable, Sendable {
    public var key: String
    public var occurrenceKey: String
    public var ruleId: Id
    public var activityId: Id
    /// The day this segment is drawn on.
    public var date: LocalDate
    /// The day the underlying occurrence started, which differs from `date` for
    /// the tail of a block that ran past midnight. Anything scoped to the
    /// occurrence (notes, checklists) must key off this, not `date`.
    public var occurrenceDate: LocalDate
    public var startMinute: Minutes
    public var endMinute: Minutes
    public var title: String?
    public var notes: String?
    public var priority: Priority
    public var isOverridden: Bool
    public var groupId: Id?
    public var authorId: Id?
    public var assigneeId: Id?
    public var continuesFromPrevDay: Bool
    public var continuesToNextDay: Bool

    public var id: String { key }

    public init(
        key: String, occurrenceKey: String, ruleId: Id, activityId: Id, date: LocalDate,
        occurrenceDate: LocalDate, startMinute: Minutes, endMinute: Minutes, title: String? = nil,
        notes: String? = nil, priority: Priority = .none, isOverridden: Bool = false,
        groupId: Id? = nil, authorId: Id? = nil, assigneeId: Id? = nil,
        continuesFromPrevDay: Bool = false, continuesToNextDay: Bool = false
    ) {
        self.key = key
        self.occurrenceKey = occurrenceKey
        self.ruleId = ruleId
        self.activityId = activityId
        self.date = date
        self.occurrenceDate = occurrenceDate
        self.startMinute = startMinute
        self.endMinute = endMinute
        self.title = title
        self.notes = notes
        self.priority = priority
        self.isOverridden = isOverridden
        self.groupId = groupId
        self.authorId = authorId
        self.assigneeId = assigneeId
        self.continuesFromPrevDay = continuesFromPrevDay
        self.continuesToNextDay = continuesToNextDay
    }
}

public func occurrenceKey(_ ruleId: Id, _ date: LocalDate) -> String {
    "\(ruleId):\(date)"
}
