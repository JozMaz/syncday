/// A finished stretch of focus, kept for insights.
public struct FocusSession: Identifiable, SyncMeta, SyncRow, Codable, Hashable, Sendable {
    public var id: Id
    public var activityId: Id?
    public var ruleId: Id?
    public var date: LocalDate
    public var startedAt: Timestamp
    public var minutes: Int
    public var createdAt: Timestamp
    public var updatedAt: Timestamp
    public var deletedAt: Timestamp?

    public init(
        id: Id, activityId: Id? = nil, ruleId: Id? = nil, date: LocalDate, startedAt: Timestamp,
        minutes: Int, createdAt: Timestamp, updatedAt: Timestamp, deletedAt: Timestamp? = nil
    ) {
        self.id = id
        self.activityId = activityId
        self.ruleId = ruleId
        self.date = date
        self.startedAt = startedAt
        self.minutes = minutes
        self.createdAt = createdAt
        self.updatedAt = updatedAt
        self.deletedAt = deletedAt
    }

    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(id, forKey: .id)
        try container.encode(activityId, forKey: .activityId)
        try container.encode(ruleId, forKey: .ruleId)
        try container.encode(date, forKey: .date)
        try container.encode(startedAt, forKey: .startedAt)
        try container.encode(minutes, forKey: .minutes)
        try container.encode(createdAt, forKey: .createdAt)
        try container.encode(updatedAt, forKey: .updatedAt)
        try container.encode(deletedAt, forKey: .deletedAt)
    }
}
