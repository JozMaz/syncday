/// `water` and `counter` add up towards a target; `check` is a single tick a day.
/// Water is its own kind only so it can carry its own wording and glass sizes.
public enum HabitKind: String, CaseIterable, Codable, Hashable, Sendable {
    case water, counter, check
}

public enum HabitUnit: String, CaseIterable, Codable, Hashable, Sendable {
    case ml, steps, min, pages, times
}

public struct Habit: Identifiable, SyncMeta, Codable, Hashable, Sendable {
    public var id: Id
    public var name: String
    public var symbol: String
    public var color: ColorKey
    public var kind: HabitKind
    public var unit: HabitUnit
    public var target: Int
    /// What one tap adds, e.g. a 250 ml glass.
    public var step: Int
    /// Days of the week it is set for; nil means every day.
    public var byWeekday: WeekdayMask?
    /// Nil for no reminders.
    public var remindEveryMin: Int?
    public var windowFrom: Minutes
    public var windowTo: Minutes
    public var sortOrder: Int
    public var isArchived: Bool
    /// Set for a goal shared with a group, e.g. water for the whole family.
    public var groupId: Id?
    public var authorId: Id?
    /// Who it is for inside the group; nil means every member, each on their own.
    public var assigneeId: Id?
    public var createdAt: Timestamp
    public var updatedAt: Timestamp
    public var deletedAt: Timestamp?

    public init(
        id: Id, name: String, symbol: String, color: ColorKey, kind: HabitKind, unit: HabitUnit,
        target: Int, step: Int, byWeekday: WeekdayMask? = nil, remindEveryMin: Int? = nil,
        windowFrom: Minutes, windowTo: Minutes, sortOrder: Int, isArchived: Bool,
        groupId: Id? = nil, authorId: Id? = nil, assigneeId: Id? = nil,
        createdAt: Timestamp, updatedAt: Timestamp, deletedAt: Timestamp? = nil
    ) {
        self.id = id
        self.name = name
        self.symbol = symbol
        self.color = color
        self.kind = kind
        self.unit = unit
        self.target = target
        self.step = step
        self.byWeekday = byWeekday
        self.remindEveryMin = remindEveryMin
        self.windowFrom = windowFrom
        self.windowTo = windowTo
        self.sortOrder = sortOrder
        self.isArchived = isArchived
        self.groupId = groupId
        self.authorId = authorId
        self.assigneeId = assigneeId
        self.createdAt = createdAt
        self.updatedAt = updatedAt
        self.deletedAt = deletedAt
    }

    public init(
        id: Id, draft: HabitDraft, sortOrder: Int, isArchived: Bool = false,
        groupId: Id? = nil, authorId: Id? = nil, assigneeId: Id? = nil,
        createdAt: Timestamp, updatedAt: Timestamp, deletedAt: Timestamp? = nil
    ) {
        self.init(
            id: id, name: draft.name, symbol: draft.symbol, color: draft.color, kind: draft.kind,
            unit: draft.unit, target: draft.target, step: draft.step, byWeekday: draft.byWeekday,
            remindEveryMin: draft.remindEveryMin, windowFrom: draft.windowFrom, windowTo: draft.windowTo,
            sortOrder: sortOrder, isArchived: isArchived, groupId: groupId, authorId: authorId,
            assigneeId: assigneeId, createdAt: createdAt, updatedAt: updatedAt, deletedAt: deletedAt
        )
    }

    public var draft: HabitDraft {
        HabitDraft(
            name: name, symbol: symbol, color: color, kind: kind, unit: unit, target: target,
            step: step, byWeekday: byWeekday, remindEveryMin: remindEveryMin,
            windowFrom: windowFrom, windowTo: windowTo
        )
    }

    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(id, forKey: .id)
        try container.encode(name, forKey: .name)
        try container.encode(symbol, forKey: .symbol)
        try container.encode(color, forKey: .color)
        try container.encode(kind, forKey: .kind)
        try container.encode(unit, forKey: .unit)
        try container.encode(target, forKey: .target)
        try container.encode(step, forKey: .step)
        try container.encode(byWeekday, forKey: .byWeekday)
        try container.encode(remindEveryMin, forKey: .remindEveryMin)
        try container.encode(windowFrom, forKey: .windowFrom)
        try container.encode(windowTo, forKey: .windowTo)
        try container.encode(sortOrder, forKey: .sortOrder)
        try container.encode(isArchived, forKey: .isArchived)
        try container.encode(groupId, forKey: .groupId)
        try container.encode(authorId, forKey: .authorId)
        try container.encode(assigneeId, forKey: .assigneeId)
        try container.encode(createdAt, forKey: .createdAt)
        try container.encode(updatedAt, forKey: .updatedAt)
        try container.encode(deletedAt, forKey: .deletedAt)
    }
}

/// One row per tap rather than a running total per day, so two devices logging
/// at once add up instead of overwriting each other. Undo tombstones a row.
public struct HabitLog: Identifiable, SyncMeta, Codable, Hashable, Sendable {
    public var id: Id
    public var habitId: Id
    public var date: LocalDate
    public var amount: Int
    /// Minute of the day it was logged, which paces the next reminder.
    public var minute: Minutes
    /// Copied from the habit so the log is visible to the same group.
    public var groupId: Id?
    /// Who logged it; nil only until the server has stamped it.
    public var authorId: Id?
    public var createdAt: Timestamp
    public var updatedAt: Timestamp
    public var deletedAt: Timestamp?

    public init(
        id: Id, habitId: Id, date: LocalDate, amount: Int, minute: Minutes,
        groupId: Id? = nil, authorId: Id? = nil,
        createdAt: Timestamp, updatedAt: Timestamp, deletedAt: Timestamp? = nil
    ) {
        self.id = id
        self.habitId = habitId
        self.date = date
        self.amount = amount
        self.minute = minute
        self.groupId = groupId
        self.authorId = authorId
        self.createdAt = createdAt
        self.updatedAt = updatedAt
        self.deletedAt = deletedAt
    }

    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(id, forKey: .id)
        try container.encode(habitId, forKey: .habitId)
        try container.encode(date, forKey: .date)
        try container.encode(amount, forKey: .amount)
        try container.encode(minute, forKey: .minute)
        try container.encode(groupId, forKey: .groupId)
        try container.encode(authorId, forKey: .authorId)
        try container.encode(createdAt, forKey: .createdAt)
        try container.encode(updatedAt, forKey: .updatedAt)
        try container.encode(deletedAt, forKey: .deletedAt)
    }
}

extension Habit: SyncRow, SharedRow {}
extension HabitLog: SyncRow, SharedRow {}

/// The fields a person picks when setting up a habit; the rest are bookkeeping.
public struct HabitDraft: Codable, Hashable, Sendable {
    public var name: String
    public var symbol: String
    public var color: ColorKey
    public var kind: HabitKind
    public var unit: HabitUnit
    public var target: Int
    public var step: Int
    public var byWeekday: WeekdayMask?
    public var remindEveryMin: Int?
    public var windowFrom: Minutes
    public var windowTo: Minutes

    public init(
        name: String, symbol: String, color: ColorKey, kind: HabitKind, unit: HabitUnit,
        target: Int, step: Int, byWeekday: WeekdayMask? = nil, remindEveryMin: Int? = nil,
        windowFrom: Minutes, windowTo: Minutes
    ) {
        self.name = name
        self.symbol = symbol
        self.color = color
        self.kind = kind
        self.unit = unit
        self.target = target
        self.step = step
        self.byWeekday = byWeekday
        self.remindEveryMin = remindEveryMin
        self.windowFrom = windowFrom
        self.windowTo = windowTo
    }

    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(name, forKey: .name)
        try container.encode(symbol, forKey: .symbol)
        try container.encode(color, forKey: .color)
        try container.encode(kind, forKey: .kind)
        try container.encode(unit, forKey: .unit)
        try container.encode(target, forKey: .target)
        try container.encode(step, forKey: .step)
        try container.encode(byWeekday, forKey: .byWeekday)
        try container.encode(remindEveryMin, forKey: .remindEveryMin)
        try container.encode(windowFrom, forKey: .windowFrom)
        try container.encode(windowTo, forKey: .windowTo)
    }
}

/// Who a new habit is for: just me, a whole group, or one person in it.
public struct HabitAudience: Codable, Hashable, Sendable {
    public var groupId: Id?
    public var assigneeId: Id?

    public init(groupId: Id? = nil, assigneeId: Id? = nil) {
        self.groupId = groupId
        self.assigneeId = assigneeId
    }

    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(groupId, forKey: .groupId)
        try container.encode(assigneeId, forKey: .assigneeId)
    }
}
