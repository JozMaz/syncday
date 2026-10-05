extension Habit {
    /// Takes on everything a person sets in the editor, leaving the bookkeeping alone.
    public mutating func apply(_ draft: HabitDraft, audience: HabitAudience) {
        name = draft.name
        symbol = draft.symbol
        color = draft.color
        kind = draft.kind
        unit = draft.unit
        target = draft.target
        step = draft.step
        byWeekday = draft.byWeekday
        remindEveryMin = draft.remindEveryMin
        windowFrom = draft.windowFrom
        windowTo = draft.windowTo
        groupId = audience.groupId
        assigneeId = audience.assigneeId
    }
}

extension HabitDraft {
    /// A goal needs a name and something to count towards.
    public var isComplete: Bool {
        !name.trimmed.isEmpty && target > 0 && step > 0
    }

    public var trimmed: HabitDraft {
        var draft = self
        draft.name = name.trimmed
        return draft
    }
}
