/// A line under an event's note. `occurrenceDate` is the scope: nil when the
/// line belongs to the event itself and every repeat shows it, a date when it
/// belongs to that one day. See `ScheduleRule.detailsScope(on:)`.
public struct ChecklistItem: Identifiable, SyncMeta, Codable, Hashable, Sendable {
    public var id: Id
    public var ruleId: Id
    public var occurrenceDate: LocalDate?
    public var text: String
    /// The day this line was ticked on, rather than a flag. A shared line has to
    /// share its text without sharing its ticks, or Monday's progress would show
    /// up again on Tuesday.
    public var doneOn: LocalDate?
    public var sortOrder: Int
    /// How many levels in from the list's edge, making the line a sub-task of
    /// the nearest one above it that sits further out. Nil is the edge.
    public var indent: Int?
    /// Set when the event belongs to a group, so the row is shared with it.
    public var groupId: Id?
    public var authorId: Id?
    public var createdAt: Timestamp
    public var updatedAt: Timestamp
    public var deletedAt: Timestamp?

    public init(
        id: Id, ruleId: Id, occurrenceDate: LocalDate? = nil, text: String, doneOn: LocalDate? = nil,
        sortOrder: Int, indent: Int? = nil, groupId: Id? = nil, authorId: Id? = nil, createdAt: Timestamp,
        updatedAt: Timestamp, deletedAt: Timestamp? = nil
    ) {
        self.id = id
        self.ruleId = ruleId
        self.occurrenceDate = occurrenceDate
        self.text = text
        self.doneOn = doneOn
        self.sortOrder = sortOrder
        self.indent = indent
        self.groupId = groupId
        self.authorId = authorId
        self.createdAt = createdAt
        self.updatedAt = updatedAt
        self.deletedAt = deletedAt
    }

    public static let maxIndent = 3

    public var level: Int { min(max(indent ?? 0, 0), Self.maxIndent) }

    public func isDone(on date: LocalDate) -> Bool {
        doneOn == date
    }

    /// Nil fields go out as explicit nulls: the sync push only overwrites the keys
    /// it receives, so a cleared value left out would never reach the server.
    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(id, forKey: .id)
        try container.encode(ruleId, forKey: .ruleId)
        try container.encode(occurrenceDate, forKey: .occurrenceDate)
        try container.encode(text, forKey: .text)
        try container.encode(doneOn, forKey: .doneOn)
        try container.encode(sortOrder, forKey: .sortOrder)
        try container.encode(indent, forKey: .indent)
        try container.encode(groupId, forKey: .groupId)
        try container.encode(authorId, forKey: .authorId)
        try container.encode(createdAt, forKey: .createdAt)
        try container.encode(updatedAt, forKey: .updatedAt)
        try container.encode(deletedAt, forKey: .deletedAt)
    }
}

public func itemsForScope(_ items: [ChecklistItem], ruleId: Id, scope: LocalDate?) -> [ChecklistItem] {
    items
        .filter { !$0.isDeleted && $0.ruleId == ruleId && $0.occurrenceDate == scope }
        .sorted { ($0.sortOrder, $0.createdAt) < ($1.sortOrder, $1.createdAt) }
}

/// A line and its sub-tasks: the lines after it that sit further in, up to the
/// next one that does not. Ticking a line ticks its sub-tasks with it.
public func checklistBranch(of item: ChecklistItem, in items: [ChecklistItem]) -> [ChecklistItem] {
    guard let start = items.firstIndex(where: { $0.id == item.id }) else { return [item] }
    let rest = items[items.index(after: start)...].prefix { $0.level > item.level }
    return [items[start]] + rest
}

public struct ChecklistProgress: Hashable, Sendable {
    public let done: Int
    public let total: Int
}

public func checklistProgress(_ items: [ChecklistItem], on date: LocalDate) -> ChecklistProgress {
    ChecklistProgress(done: items.count { $0.isDone(on: date) }, total: items.count)
}

/// Longest list a block of this length may preview, before it crowds the day.
private let maxPreview = 6
private let minutesPerLine = 30
private let minDurationForPreview = 45

/// How many lines a block can show on the day view. Tied to duration so a short
/// workout shows a couple and a long stretch shows more, rather than every card
/// growing to fit whatever list it holds.
public func checklistCapacity(_ durationMin: DurationMinutes) -> Int {
    guard durationMin >= minDurationForPreview else { return 0 }
    return min(maxPreview, durationMin / minutesPerLine)
}

public struct ChecklistPreview: Hashable, Sendable {
    public let shown: [ChecklistItem]
    public let hidden: Int
}

/// Keeps the order the lines were written in. Floating done items to the end
/// would move a line out from under the finger that just ticked it.
public func checklistPreview(_ items: [ChecklistItem], durationMin: DurationMinutes) -> ChecklistPreview {
    let capacity = checklistCapacity(durationMin)
    return ChecklistPreview(shown: Array(items.prefix(capacity)), hidden: max(0, items.count - capacity))
}

/// Places a new line after the current last one, leaving gaps for reordering.
public func nextSortOrder(_ items: [ChecklistItem]) -> Int {
    (items.map(\.sortOrder).max() ?? -1) + 1
}

/// A line while it is being edited; `id` is nil until the line is first saved.
public struct ChecklistDraft: Hashable, Sendable {
    public var id: Id?
    public var text: String
    public var indent: Int

    public init(id: Id? = nil, text: String, indent: Int = 0) {
        self.id = id
        self.text = text
        self.indent = indent
    }

    public init(_ item: ChecklistItem) {
        self.init(id: item.id, text: item.text, indent: item.level)
    }
}

public struct ChecklistDiff: Hashable, Sendable {
    public struct Insert: Hashable, Sendable {
        public let text: String
        public let sortOrder: Int
        public let indent: Int

        public init(text: String, sortOrder: Int, indent: Int = 0) {
            self.text = text
            self.sortOrder = sortOrder
            self.indent = indent
        }
    }

    public struct Update: Hashable, Sendable {
        public let id: Id
        public let text: String
        public let sortOrder: Int
        public let indent: Int

        public init(id: Id, text: String, sortOrder: Int, indent: Int = 0) {
            self.id = id
            self.text = text
            self.sortOrder = sortOrder
            self.indent = indent
        }
    }

    public var inserts: [Insert] = []
    public var updates: [Update] = []
    public var removals: [Id] = []

    public var isEmpty: Bool {
        inserts.isEmpty && updates.isEmpty && removals.isEmpty
    }
}

/// What a form has to write to turn `existing` into `drafts`. Ticks are left
/// alone: the editor changes what the lines say, never what has been done.
public func diffChecklist(_ existing: [ChecklistItem], _ drafts: [ChecklistDraft]) -> ChecklistDiff {
    var kept = Set<Id>()
    var diff = ChecklistDiff()
    for (sortOrder, draft) in drafts.enumerated() {
        let text = draft.text.trimmed
        guard !text.isEmpty else { continue }
        guard let id = draft.id, let match = existing.first(where: { $0.id == id }) else {
            diff.inserts.append(.init(text: text, sortOrder: sortOrder, indent: draft.indent))
            continue
        }
        kept.insert(match.id)
        if match.text != text || match.sortOrder != sortOrder || match.level != draft.indent {
            diff.updates.append(.init(id: match.id, text: text, sortOrder: sortOrder, indent: draft.indent))
        }
    }
    diff.removals = existing.filter { !kept.contains($0.id) }.map(\.id)
    return diff
}
