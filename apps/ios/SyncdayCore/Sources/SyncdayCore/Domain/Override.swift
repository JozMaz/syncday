public enum OverrideStatus: String, CaseIterable, Codable, Hashable, Sendable {
    case modified, cancelled
}

/// `occurrenceDate` always refers to the rule's original anchor date. Moving an
/// occurrence to a different day is modelled as cancel + new one-off rule, which
/// keeps the lookup key unambiguous.
public struct OccurrenceOverride: Identifiable, SyncMeta, Codable, Hashable, Sendable {
    public var id: Id
    public var ruleId: Id
    public var occurrenceDate: LocalDate
    public var status: OverrideStatus
    public var startMinute: Minutes?
    public var durationMin: DurationMinutes?
    public var activityId: Id?
    public var title: String?
    public var notes: String?
    /// Nil inherits the rule's priority.
    public var priority: Priority?
    /// Set when the event belongs to a group, so the row is shared with it.
    public var groupId: Id?
    public var authorId: Id?
    public var createdAt: Timestamp
    public var updatedAt: Timestamp
    public var deletedAt: Timestamp?

    public init(
        id: Id, ruleId: Id, occurrenceDate: LocalDate, status: OverrideStatus = .modified,
        startMinute: Minutes? = nil, durationMin: DurationMinutes? = nil, activityId: Id? = nil,
        title: String? = nil, notes: String? = nil, priority: Priority? = nil, groupId: Id? = nil, authorId: Id? = nil,
        createdAt: Timestamp, updatedAt: Timestamp, deletedAt: Timestamp? = nil
    ) {
        self.id = id
        self.ruleId = ruleId
        self.occurrenceDate = occurrenceDate
        self.status = status
        self.startMinute = startMinute
        self.durationMin = durationMin
        self.activityId = activityId
        self.title = title
        self.notes = notes
        self.priority = priority
        self.groupId = groupId
        self.authorId = authorId
        self.createdAt = createdAt
        self.updatedAt = updatedAt
        self.deletedAt = deletedAt
    }

    /// Nil fields go out as explicit nulls: the sync push only overwrites the keys
    /// it receives, so a cleared value left out would never reach the server.
    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(id, forKey: .id)
        try container.encode(ruleId, forKey: .ruleId)
        try container.encode(occurrenceDate, forKey: .occurrenceDate)
        try container.encode(status, forKey: .status)
        try container.encode(startMinute, forKey: .startMinute)
        try container.encode(durationMin, forKey: .durationMin)
        try container.encode(activityId, forKey: .activityId)
        try container.encode(title, forKey: .title)
        try container.encode(notes, forKey: .notes)
        try container.encode(priority, forKey: .priority)
        try container.encode(groupId, forKey: .groupId)
        try container.encode(authorId, forKey: .authorId)
        try container.encode(createdAt, forKey: .createdAt)
        try container.encode(updatedAt, forKey: .updatedAt)
        try container.encode(deletedAt, forKey: .deletedAt)
    }
}

public func overrideKey(_ ruleId: Id, _ occurrenceDate: LocalDate) -> String {
    "\(ruleId):\(occurrenceDate)"
}
