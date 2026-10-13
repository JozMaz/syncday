/// One plan in a day template: what it is and when, without a date.
public struct DayTemplateItem: Codable, Hashable, Sendable {
    public var activityId: Id
    public var title: String?
    public var startMinute: Minutes
    public var durationMin: DurationMinutes
    public var priority: Priority
    /// The group it was shared with; dropped on applying where that is no longer possible.
    public var groupId: Id?

    public init(
        activityId: Id, title: String? = nil, startMinute: Minutes, durationMin: DurationMinutes,
        priority: Priority = .none, groupId: Id? = nil
    ) {
        self.activityId = activityId
        self.title = title
        self.startMinute = startMinute
        self.durationMin = durationMin
        self.priority = priority
        self.groupId = groupId
    }
}

/// A day worth repeating, such as "Workday" or "Weekend with the kids", saved
/// so it can be laid onto another day in one go. Private to its owner.
public struct DayTemplate: Identifiable, SyncMeta, SyncRow, Codable, Hashable, Sendable {
    public var id: Id
    public var name: String
    public var items: [DayTemplateItem]
    public var createdAt: Timestamp
    public var updatedAt: Timestamp
    public var deletedAt: Timestamp?

    public init(
        id: Id, name: String, items: [DayTemplateItem], createdAt: Timestamp, updatedAt: Timestamp,
        deletedAt: Timestamp? = nil
    ) {
        self.id = id
        self.name = name
        self.items = items
        self.createdAt = createdAt
        self.updatedAt = updatedAt
        self.deletedAt = deletedAt
    }
}

/// The most plans one template holds, matching what the server accepts.
public let dayTemplateItemLimit = 60

/// A day's plans as template items: only those starting on that day, so a
/// night's sleep begun the evening before is not taken twice, at their full
/// length even when they run past midnight.
public func dayTemplateItems(_ occurrences: [Occurrence], on date: LocalDate, including ruleIds: Set<Id>) -> [DayTemplateItem] {
    occurrences
        .filter { $0.date == date && ruleIds.contains($0.ruleId) }
        .sorted { ($0.startMinute, $0.durationMin, $0.key) < ($1.startMinute, $1.durationMin, $1.key) }
        .prefix(dayTemplateItemLimit)
        .map {
            DayTemplateItem(
                activityId: $0.activityId, title: $0.title, startMinute: $0.startMinute, durationMin: $0.durationMin,
                priority: $0.priority, groupId: $0.groupId
            )
        }
}

extension DayTemplate {
    /// From the first start to the last end, for "07:00 – 21:30"; nil when empty.
    public var span: (start: Minutes, end: Minutes)? {
        guard let start = items.map(\.startMinute).min(), let end = items.map({ $0.startMinute + $0.durationMin }).max() else {
            return nil
        }
        return (start, end)
    }
}
