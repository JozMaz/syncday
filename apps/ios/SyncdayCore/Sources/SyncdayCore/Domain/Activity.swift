/// What makes two activities look the same to a person.
public protocol ActivityLook {
    var name: String { get }
    var symbol: String { get }
    var color: ColorKey { get }
}

public struct Activity: Identifiable, SyncMeta, ActivityLook, Codable, Hashable, Sendable {
    public var id: Id
    public var name: String
    public var symbol: String
    public var color: ColorKey
    public var defaultDurationMin: DurationMinutes
    public var sortOrder: Int
    public var isArchived: Bool
    /// Nil for a personal activity; set when the activity belongs to a group.
    public var groupId: Id?
    public var authorId: Id?
    public var createdAt: Timestamp
    public var updatedAt: Timestamp
    public var deletedAt: Timestamp?

    public init(
        id: Id, name: String, symbol: String, color: ColorKey, defaultDurationMin: DurationMinutes,
        sortOrder: Int, isArchived: Bool = false, groupId: Id? = nil, authorId: Id? = nil,
        createdAt: Timestamp, updatedAt: Timestamp, deletedAt: Timestamp? = nil
    ) {
        self.id = id
        self.name = name
        self.symbol = symbol
        self.color = color
        self.defaultDurationMin = defaultDurationMin
        self.sortOrder = sortOrder
        self.isArchived = isArchived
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
        try container.encode(name, forKey: .name)
        try container.encode(symbol, forKey: .symbol)
        try container.encode(color, forKey: .color)
        try container.encode(defaultDurationMin, forKey: .defaultDurationMin)
        try container.encode(sortOrder, forKey: .sortOrder)
        try container.encode(isArchived, forKey: .isArchived)
        try container.encode(groupId, forKey: .groupId)
        try container.encode(authorId, forKey: .authorId)
        try container.encode(createdAt, forKey: .createdAt)
        try container.encode(updatedAt, forKey: .updatedAt)
        try container.encode(deletedAt, forKey: .deletedAt)
    }
}

public struct ActivityPreset: ActivityLook, Hashable, Sendable {
    public let name: String
    public let symbol: String
    public let color: ColorKey
    public let defaultDurationMin: DurationMinutes
}

public let activityPresets: [ActivityPreset] = [
    ActivityPreset(name: "Sleep", symbol: "moon.fill", color: .indigo, defaultDurationMin: 480),
    ActivityPreset(name: "Work", symbol: "laptopcomputer", color: .blue, defaultDurationMin: 480),
    ActivityPreset(name: "Meeting", symbol: "person.2.fill", color: .purple, defaultDurationMin: 30),
    ActivityPreset(name: "Lunch", symbol: "fork.knife", color: .amber, defaultDurationMin: 45),
    ActivityPreset(name: "Breakfast", symbol: "cup.and.saucer.fill", color: .orange, defaultDurationMin: 30),
    ActivityPreset(name: "Dinner", symbol: "takeoutbag.and.cup.and.straw.fill", color: .brown, defaultDurationMin: 60),
    ActivityPreset(name: "Drive", symbol: "car.fill", color: .cyan, defaultDurationMin: 30),
    ActivityPreset(name: "Gym", symbol: "figure.strengthtraining.traditional", color: .red, defaultDurationMin: 90),
    ActivityPreset(name: "Run", symbol: "figure.run", color: .green, defaultDurationMin: 45),
    ActivityPreset(name: "Study", symbol: "book.fill", color: .teal, defaultDurationMin: 60),
    ActivityPreset(name: "Focus", symbol: "brain.head.profile", color: .pink, defaultDurationMin: 90),
    ActivityPreset(name: "Break", symbol: "pause.circle.fill", color: .graphite, defaultDurationMin: 15),
]

/// Two activities look the same to a person when the name, icon and colour
/// match. Used to avoid a group ending up with five copies of "Gym" because
/// five members each shared one.
public func sameActivityLook(_ a: some ActivityLook, _ b: some ActivityLook) -> Bool {
    a.name.trimmed.lowercased() == b.name.trimmed.lowercased() && a.symbol == b.symbol && a.color == b.color
}

private func normaliseName(_ name: String) -> String {
    name.split(whereSeparator: \.isWhitespace).joined(separator: " ").lowercased()
}

/// Another activity in the same library already going by this name. Names are
/// how people tell activities apart, so two called "Work" side by side is only
/// ever a mistake; case and stray spaces do not make them different.
public func findActivityNamed(
    _ candidates: [Activity], _ name: String, groupId: Id?, except exceptId: Id? = nil
) -> Activity? {
    let wanted = normaliseName(name)
    guard !wanted.isEmpty else { return nil }
    return candidates.first { candidate in
        candidate.id != exceptId && !candidate.isDeleted && candidate.groupId == groupId
            && normaliseName(candidate.name) == wanted
    }
}

public func findEquivalentActivity(_ candidates: [Activity], _ template: some ActivityLook) -> Activity? {
    candidates.first { sameActivityLook($0, template) }
}

/// What the picker shows while composing a group event: the group's own
/// activities, plus the personal ones that have no counterpart there yet. A
/// personal pick is copied into the group on save, so both lead to the same
/// tile the next time round.
public func mergeActivityChoices(_ groupActivities: [Activity], _ personalActivities: [Activity]) -> [Activity] {
    groupActivities + personalActivities.filter { findEquivalentActivity(groupActivities, $0) == nil }
}
