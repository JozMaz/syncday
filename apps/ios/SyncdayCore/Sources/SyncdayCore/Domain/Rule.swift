public enum Frequency: String, CaseIterable, Codable, Hashable, Sendable {
    case none, daily, weekly, monthly
}

/// Where an event's note and checklist live. `series` keeps one copy on the event
/// so every repeat shows it; `day` gives each occurrence its own. Meaningless for
/// a one-off, which has a single day either way.
public enum DetailScope: String, CaseIterable, Codable, Hashable, Sendable {
    case series, day
}

/// A one-off event is a rule with `freq: .none`: one model, one code path,
/// no `isRecurring` branching anywhere downstream.
public struct ScheduleRule: Identifiable, SyncMeta, Codable, Hashable, Sendable {
    public var id: Id
    public var activityId: Id
    public var title: String?
    public var notes: String?
    public var startMinute: Minutes
    public var durationMin: DurationMinutes
    public var freq: Frequency
    public var detailScope: DetailScope
    public var interval: Int
    public var byWeekday: WeekdayMask?
    public var byMonthDay: Int?
    public var startDate: LocalDate
    public var untilDate: LocalDate?
    public var priority: Priority
    /// Nil for a personal event; set when the event belongs to a group.
    public var groupId: Id?
    /// Who created it. Survives edits by other members, so a card can say whose it is.
    public var authorId: Id?
    /// The one member a group event is for, e.g. a shift; nil means everyone.
    public var assigneeId: Id?
    public var createdAt: Timestamp
    public var updatedAt: Timestamp
    public var deletedAt: Timestamp?

    public init(
        id: Id, activityId: Id, title: String? = nil, notes: String? = nil,
        startMinute: Minutes, durationMin: DurationMinutes, freq: Frequency = .none,
        detailScope: DetailScope = .series, interval: Int = 1, byWeekday: WeekdayMask? = nil,
        byMonthDay: Int? = nil, startDate: LocalDate, untilDate: LocalDate? = nil,
        priority: Priority = .none, groupId: Id? = nil, authorId: Id? = nil, assigneeId: Id? = nil,
        createdAt: Timestamp, updatedAt: Timestamp, deletedAt: Timestamp? = nil
    ) {
        self.id = id
        self.activityId = activityId
        self.title = title
        self.notes = notes
        self.startMinute = startMinute
        self.durationMin = durationMin
        self.freq = freq
        self.detailScope = detailScope
        self.interval = interval
        self.byWeekday = byWeekday
        self.byMonthDay = byMonthDay
        self.startDate = startDate
        self.untilDate = untilDate
        self.priority = priority
        self.groupId = groupId
        self.authorId = authorId
        self.assigneeId = assigneeId
        self.createdAt = createdAt
        self.updatedAt = updatedAt
        self.deletedAt = deletedAt
    }

    /// The day the rule's details are scoped to, or nil when they belong to the
    /// event itself. Both the note and the checklist key off this, so the two can
    /// never drift apart into different scopes.
    public func detailsScope(on date: LocalDate) -> LocalDate? {
        detailsScopeOf(freq: freq, detailScope: detailScope, date: date)
    }

    /// Nil fields go out as explicit nulls: the sync push only overwrites the keys
    /// it receives, so a cleared value left out would never reach the server.
    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(id, forKey: .id)
        try container.encode(activityId, forKey: .activityId)
        try container.encode(title, forKey: .title)
        try container.encode(notes, forKey: .notes)
        try container.encode(startMinute, forKey: .startMinute)
        try container.encode(durationMin, forKey: .durationMin)
        try container.encode(freq, forKey: .freq)
        try container.encode(detailScope, forKey: .detailScope)
        try container.encode(interval, forKey: .interval)
        try container.encode(byWeekday, forKey: .byWeekday)
        try container.encode(byMonthDay, forKey: .byMonthDay)
        try container.encode(startDate, forKey: .startDate)
        try container.encode(untilDate, forKey: .untilDate)
        try container.encode(priority, forKey: .priority)
        try container.encode(groupId, forKey: .groupId)
        try container.encode(authorId, forKey: .authorId)
        try container.encode(assigneeId, forKey: .assigneeId)
        try container.encode(createdAt, forKey: .createdAt)
        try container.encode(updatedAt, forKey: .updatedAt)
        try container.encode(deletedAt, forKey: .deletedAt)
    }
}

public func detailsScopeOf(freq: Frequency, detailScope: DetailScope, date: LocalDate) -> LocalDate? {
    freq != .none && detailScope == .day ? date : nil
}
