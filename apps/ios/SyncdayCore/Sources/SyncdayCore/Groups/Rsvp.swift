public enum RsvpAnswer: String, CaseIterable, Codable, Hashable, Sendable {
    case going, maybe, no
}

/// One member's answer to one occurrence of a group event.
public struct EventResponse: Identifiable, SyncMeta, Codable, Hashable, Sendable {
    public var id: Id
    public var ruleId: Id
    public var occurrenceDate: LocalDate
    public var answer: RsvpAnswer
    public var groupId: Id?
    public var authorId: Id?
    public var createdAt: Timestamp
    public var updatedAt: Timestamp
    public var deletedAt: Timestamp?

    public init(
        id: Id, ruleId: Id, occurrenceDate: LocalDate, answer: RsvpAnswer,
        groupId: Id? = nil, authorId: Id? = nil,
        createdAt: Timestamp, updatedAt: Timestamp, deletedAt: Timestamp? = nil
    ) {
        self.id = id
        self.ruleId = ruleId
        self.occurrenceDate = occurrenceDate
        self.answer = answer
        self.groupId = groupId
        self.authorId = authorId
        self.createdAt = createdAt
        self.updatedAt = updatedAt
        self.deletedAt = deletedAt
    }

    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(id, forKey: .id)
        try container.encode(ruleId, forKey: .ruleId)
        try container.encode(occurrenceDate, forKey: .occurrenceDate)
        try container.encode(answer, forKey: .answer)
        try container.encode(groupId, forKey: .groupId)
        try container.encode(authorId, forKey: .authorId)
        try container.encode(createdAt, forKey: .createdAt)
        try container.encode(updatedAt, forKey: .updatedAt)
        try container.encode(deletedAt, forKey: .deletedAt)
    }
}

extension EventResponse: SharedRow {}

public struct RsvpSummary: Hashable, Sendable {
    public var going: [Id]
    public var maybe: [Id]
    public var no: [Id]

    public init(going: [Id] = [], maybe: [Id] = [], no: [Id] = []) {
        self.going = going
        self.maybe = maybe
        self.no = no
    }

    public subscript(answer: RsvpAnswer) -> [Id] {
        get {
            switch answer {
            case .going: going
            case .maybe: maybe
            case .no: no
            }
        }
        set {
            switch answer {
            case .going: going = newValue
            case .maybe: maybe = newValue
            case .no: no = newValue
            }
        }
    }
}

/// Latest answer per person wins, so changing your mind replaces the old one.
public func summarizeRsvp(
    _ responses: [EventResponse], ruleId: Id, date: LocalDate, viewerId: Id?
) -> (summary: RsvpSummary, mine: RsvpAnswer?) {
    var order: [Id] = []
    var latest: [Id: EventResponse] = [:]
    for response in responses {
        if response.isDeleted || response.ruleId != ruleId || response.occurrenceDate != date { continue }
        guard let who = response.authorId ?? viewerId else { continue }
        if let current = latest[who] {
            if response.updatedAt > current.updatedAt { latest[who] = response }
        } else {
            order.append(who)
            latest[who] = response
        }
    }

    var summary = RsvpSummary()
    for who in order { summary[latest[who]!.answer].append(who) }
    return (summary, viewerId.flatMap { latest[$0]?.answer })
}

/// A short message pinned to a group, e.g. "No practice on Thursday".
public struct GroupNote: Identifiable, SyncMeta, Codable, Hashable, Sendable {
    public var id: Id
    public var groupId: Id?
    public var authorId: Id?
    public var text: String
    public var createdAt: Timestamp
    public var updatedAt: Timestamp
    public var deletedAt: Timestamp?

    public init(
        id: Id, groupId: Id? = nil, authorId: Id? = nil, text: String,
        createdAt: Timestamp, updatedAt: Timestamp, deletedAt: Timestamp? = nil
    ) {
        self.id = id
        self.groupId = groupId
        self.authorId = authorId
        self.text = text
        self.createdAt = createdAt
        self.updatedAt = updatedAt
        self.deletedAt = deletedAt
    }

    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(id, forKey: .id)
        try container.encode(groupId, forKey: .groupId)
        try container.encode(authorId, forKey: .authorId)
        try container.encode(text, forKey: .text)
        try container.encode(createdAt, forKey: .createdAt)
        try container.encode(updatedAt, forKey: .updatedAt)
        try container.encode(deletedAt, forKey: .deletedAt)
    }
}

extension GroupNote: SharedRow {}
