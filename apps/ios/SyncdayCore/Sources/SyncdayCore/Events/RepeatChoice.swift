/// How the editor offers repetition. Daily and weekly are one choice there —
/// which days it comes round on — stored as a daily rule when every day is
/// ticked and a weekly one otherwise.
public enum RepeatMode: String, CaseIterable, Hashable, Sendable {
    case once, days, monthly

    public init(_ freq: Frequency) {
        switch freq {
        case .none: self = .once
        case .daily, .weekly: self = .days
        case .monthly: self = .monthly
        }
    }
}

public struct RepeatChoice: Hashable, Sendable {
    public var freq: Frequency
    public var byWeekday: WeekdayMask?

    public init(freq: Frequency, byWeekday: WeekdayMask? = nil) {
        self.freq = freq
        self.byWeekday = byWeekday
    }

    /// The days ticked in the picker. A weekly rule without days of its own falls
    /// on its start date's weekday.
    public func days(startingOn start: LocalDate) -> WeekdayMask {
        freq == .daily ? .all : byWeekday ?? WeekdayMask(start.weekday)
    }

    public static func days(_ mask: WeekdayMask) -> RepeatChoice {
        mask == .all ? RepeatChoice(freq: .daily) : RepeatChoice(freq: .weekly, byWeekday: mask)
    }

    /// Switching to "Repeats" starts from every day, the most common answer.
    public static func mode(_ mode: RepeatMode) -> RepeatChoice {
        switch mode {
        case .once: RepeatChoice(freq: .none)
        case .days: days(.all)
        case .monthly: RepeatChoice(freq: .monthly)
        }
    }
}
