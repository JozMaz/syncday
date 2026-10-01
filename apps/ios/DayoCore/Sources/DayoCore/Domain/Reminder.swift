public enum ReminderAnchor: String, CaseIterable, Codable, Hashable, Sendable {
    case start, end
}

public struct Reminder: Identifiable, SyncMeta, Codable, Hashable, Sendable {
    public var id: Id
    public var ruleId: Id
    public var anchor: ReminderAnchor
    public var offsetMin: Int
    public var enabled: Bool
    public var createdAt: Timestamp
    public var updatedAt: Timestamp
    public var deletedAt: Timestamp?

    public init(
        id: Id, ruleId: Id, anchor: ReminderAnchor, offsetMin: Int, enabled: Bool = true,
        createdAt: Timestamp, updatedAt: Timestamp, deletedAt: Timestamp? = nil
    ) {
        self.id = id
        self.ruleId = ruleId
        self.anchor = anchor
        self.offsetMin = offsetMin
        self.enabled = enabled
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
        try container.encode(anchor, forKey: .anchor)
        try container.encode(offsetMin, forKey: .offsetMin)
        try container.encode(enabled, forKey: .enabled)
        try container.encode(createdAt, forKey: .createdAt)
        try container.encode(updatedAt, forKey: .updatedAt)
        try container.encode(deletedAt, forKey: .deletedAt)
    }
}

public let reminderOffsetPresets = [0, -5, -10, -15, -30, -60]
