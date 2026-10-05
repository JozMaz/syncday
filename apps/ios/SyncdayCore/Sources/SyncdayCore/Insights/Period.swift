/// The spans insights can look back over.
public enum InsightsPeriod: String, CaseIterable, Hashable, Sendable {
    case day, week, month
}

extension DateRange {
    /// The range a period covers around `date`: the day, its Monday-to-Sunday
    /// week, or its whole calendar month.
    public init(_ period: InsightsPeriod, around date: LocalDate) {
        switch period {
        case .day:
            self.init(from: date, to: date)
        case .week:
            let from = date.startOfIsoWeek
            self.init(from: from, to: from.adding(days: 6))
        case .month:
            let from = LocalDate(year: date.year, month: date.month, day: 1)!
            let last = LocalDate.daysInMonth(year: date.year, month: date.month)
            self.init(from: from, to: from.adding(days: last - 1))
        }
    }

    /// Days in the range, both ends included.
    public var dayCount: Int {
        from.days(to: to) + 1
    }

    public var dates: [LocalDate] {
        from.dates(through: to)
    }
}
