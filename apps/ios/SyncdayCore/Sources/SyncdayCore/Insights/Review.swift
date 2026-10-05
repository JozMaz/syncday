public struct DayReview: Hashable, Sendable {
    public var date: LocalDate
    public var total: Int
    public var done: Int
    public var missed: Int

    public init(date: LocalDate, total: Int = 0, done: Int = 0, missed: Int = 0) {
        self.date = date
        self.total = total
        self.done = done
        self.missed = missed
    }

    public init(date: LocalDate, _ completion: Completion) {
        self.init(date: date, total: completion.total, done: completion.done, missed: completion.missed)
    }

    public var completion: Completion {
        Completion(total: total, done: done, missed: missed)
    }
}

public struct PeriodReview: Hashable, Sendable {
    public var days: [DayReview]
    /// Totals over the days already reached; the future is not counted against you.
    public var total: Completion
    /// Share of settled events that got done, 0–1; nil before anything was settled.
    public var rate: Double?
    public var bestDay: DayReview?
    public var focusMinutes: Int

    public init(days: [DayReview], total: Completion, rate: Double? = nil, bestDay: DayReview? = nil, focusMinutes: Int) {
        self.days = days
        self.total = total
        self.rate = rate
        self.bestDay = bestDay
        self.focusMinutes = focusMinutes
    }
}

public struct FocusMinutes: Hashable, Sendable {
    public var date: LocalDate
    public var minutes: Int

    public init(date: LocalDate, minutes: Int) {
        self.date = date
        self.minutes = minutes
    }
}

public func reviewPeriod(
    days: [LocalDate: [DaySegment]], marks: MarkIndex, focus: [FocusMinutes], today: LocalDate
) -> PeriodReview {
    let reviews = days
        .sorted { $0.key < $1.key }
        .map { date, segments in
            DayReview(date: date, completionOf(segments.filter { !$0.continuesFromPrevDay }, marks))
        }

    let reached = reviews.filter { $0.date <= today }
    let total = reached.reduce(into: Completion()) { sum, day in
        sum.total += day.total
        sum.done += day.done
        sum.missed += day.missed
    }

    let settled = total.done + total.missed
    let best = reached.reduce(nil as DayReview?) { top, day in
        day.done > 0 && (top == nil || day.done > top!.done) ? day : top
    }

    return PeriodReview(
        days: reviews,
        total: total,
        rate: settled > 0 ? Double(total.done) / Double(settled) : nil,
        bestDay: best,
        focusMinutes: focus.filter { days[$0.date] != nil }.reduce(0) { $0 + $1.minutes }
    )
}
