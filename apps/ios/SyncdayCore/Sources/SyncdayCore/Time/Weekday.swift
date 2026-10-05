/// Sunday is 0, matching JavaScript's `getUTCDay` and the bit layout the server stores.
public enum Weekday: Int, CaseIterable, Codable, Hashable, Sendable {
    case sunday, monday, tuesday, wednesday, thursday, friday, saturday
}

/// A set of weekdays stored as a 7-bit integer, bit `n` for weekday `n`.
public struct WeekdayMask: OptionSet, Codable, Hashable, Sendable {
    public let rawValue: Int

    public init(rawValue: Int) {
        self.rawValue = rawValue
    }

    public init(_ weekdays: Weekday...) {
        self.init(weekdays)
    }

    public init(_ weekdays: some Sequence<Weekday>) {
        self.init(rawValue: weekdays.reduce(0) { $0 | 1 << $1.rawValue })
    }

    public func contains(_ weekday: Weekday) -> Bool {
        rawValue & (1 << weekday.rawValue) != 0
    }

    public var weekdays: [Weekday] {
        Weekday.allCases.filter(contains)
    }

    public static let all = WeekdayMask(rawValue: 0b111_1111)
    public static let workdays = WeekdayMask(.monday, .tuesday, .wednesday, .thursday, .friday)
    public static let weekend = WeekdayMask(.saturday, .sunday)
}
