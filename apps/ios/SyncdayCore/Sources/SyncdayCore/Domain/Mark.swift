public enum MarkOutcome: String, CaseIterable, Codable, Hashable, Sendable {
    case done, skipped
}

/// How one occurrence went, for the account that marked it. Private rather than
/// an override: ticking off a shared event must not tick it off for the group.
public struct OccurrenceMark: Identifiable, SyncMeta, Codable, Hashable, Sendable {
    public var id: Id
    public var ruleId: Id
    public var occurrenceDate: LocalDate
    public var outcome: MarkOutcome
    public var createdAt: Timestamp
    public var updatedAt: Timestamp
    public var deletedAt: Timestamp?

    public init(
        id: Id, ruleId: Id, occurrenceDate: LocalDate, outcome: MarkOutcome,
        createdAt: Timestamp, updatedAt: Timestamp, deletedAt: Timestamp? = nil
    ) {
        self.id = id
        self.ruleId = ruleId
        self.occurrenceDate = occurrenceDate
        self.outcome = outcome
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
        try container.encode(outcome, forKey: .outcome)
        try container.encode(createdAt, forKey: .createdAt)
        try container.encode(updatedAt, forKey: .updatedAt)
        try container.encode(deletedAt, forKey: .deletedAt)
    }
}

public typealias MarkIndex = [String: MarkOutcome]

/// Two devices can mark the same occurrence offline; the later mark wins.
public func indexMarks(_ marks: [OccurrenceMark]) -> MarkIndex {
    var newest: [String: OccurrenceMark] = [:]
    for mark in marks {
        let key = overrideKey(mark.ruleId, mark.occurrenceDate)
        if let current = newest[key], mark.updatedAt <= current.updatedAt { continue }
        newest[key] = mark
    }
    return newest.compactMapValues { $0.isDeleted ? nil : $0.outcome }
}

public func markOf(_ index: MarkIndex, _ ruleId: Id, _ occurrenceDate: LocalDate) -> MarkOutcome? {
    index[overrideKey(ruleId, occurrenceDate)]
}
