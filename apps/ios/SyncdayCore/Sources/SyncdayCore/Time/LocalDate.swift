/// A calendar day with no time zone attached, written as `YYYY-MM-DD` on the wire.
///
/// All arithmetic works on a plain day count, so daylight saving can never shift
/// a date the way a zoned `Date` would.
public struct LocalDate: Hashable, Comparable, Sendable {
    public let year: Int
    public let month: Int
    public let day: Int

    public init?(year: Int, month: Int, day: Int) {
        guard (1...12).contains(month), day >= 1, day <= LocalDate.daysInMonth(year: year, month: month) else {
            return nil
        }
        self.year = year
        self.month = month
        self.day = day
    }

    public init?(parsing string: String) {
        let parts = string.split(separator: "-", omittingEmptySubsequences: false)
        guard parts.count == 3,
              parts[0].count == 4, parts[1].count == 2, parts[2].count == 2,
              parts.allSatisfy({ $0.allSatisfy(\.isASCII) && $0.allSatisfy(\.isNumber) }),
              let year = Int(parts[0]), let month = Int(parts[1]), let day = Int(parts[2])
        else { return nil }
        self.init(year: year, month: month, day: day)
    }

    public static func daysInMonth(year: Int, month: Int) -> Int {
        switch month {
        case 2: isLeapYear(year) ? 29 : 28
        case 4, 6, 9, 11: 30
        default: 31
        }
    }

    public static func isLeapYear(_ year: Int) -> Bool {
        (year % 4 == 0 && year % 100 != 0) || year % 400 == 0
    }

    public static func < (lhs: LocalDate, rhs: LocalDate) -> Bool {
        (lhs.year, lhs.month, lhs.day) < (rhs.year, rhs.month, rhs.day)
    }
}

extension LocalDate {
    /// Days since 1970-01-01, after Howard Hinnant's `days_from_civil`.
    var dayNumber: Int {
        let y = month <= 2 ? year - 1 : year
        let era = (y >= 0 ? y : y - 399) / 400
        let yearOfEra = y - era * 400
        let dayOfYear = (153 * (month + (month > 2 ? -3 : 9)) + 2) / 5 + day - 1
        let dayOfEra = yearOfEra * 365 + yearOfEra / 4 - yearOfEra / 100 + dayOfYear
        return era * 146_097 + dayOfEra - 719_468
    }

    init(dayNumber: Int) {
        let z = dayNumber + 719_468
        let era = (z >= 0 ? z : z - 146_096) / 146_097
        let dayOfEra = z - era * 146_097
        let yearOfEra = (dayOfEra - dayOfEra / 1460 + dayOfEra / 36524 - dayOfEra / 146_096) / 365
        let dayOfYear = dayOfEra - (365 * yearOfEra + yearOfEra / 4 - yearOfEra / 100)
        let mp = (5 * dayOfYear + 2) / 153
        let day = dayOfYear - (153 * mp + 2) / 5 + 1
        let month = mp < 10 ? mp + 3 : mp - 9
        self.year = yearOfEra + era * 400 + (month <= 2 ? 1 : 0)
        self.month = month
        self.day = day
    }

    public func adding(days: Int) -> LocalDate {
        LocalDate(dayNumber: dayNumber + days)
    }

    public func days(to other: LocalDate) -> Int {
        other.dayNumber - dayNumber
    }

    /// Whole calendar months between the two, ignoring the day of the month.
    public func months(to other: LocalDate) -> Int {
        (other.year - year) * 12 + (other.month - month)
    }

    public var weekday: Weekday {
        Weekday(rawValue: ((dayNumber % 7) + 7 + 4) % 7)!
    }

    /// Anchor for `interval` arithmetic on weekly rules, matching RFC 5545 WKST=MO.
    public var startOfIsoWeek: LocalDate {
        adding(days: -((weekday.rawValue + 6) % 7))
    }

    public func clamped(to range: ClosedRange<LocalDate>) -> LocalDate {
        Swift.min(Swift.max(self, range.lowerBound), range.upperBound)
    }

    /// Every day from `self` through `end`, inclusive.
    public func dates(through end: LocalDate) -> [LocalDate] {
        guard self <= end else { return [] }
        return (0...days(to: end)).map(adding(days:))
    }
}

extension LocalDate: CustomStringConvertible {
    public var description: String {
        func pad(_ value: Int, _ width: Int) -> String {
            let digits = String(value)
            return String(repeating: "0", count: Swift.max(0, width - digits.count)) + digits
        }
        return "\(pad(year, 4))-\(pad(month, 2))-\(pad(day, 2))"
    }
}

extension LocalDate: ExpressibleByStringLiteral {
    public init(stringLiteral value: String) {
        guard let date = LocalDate(parsing: value) else { preconditionFailure("Invalid LocalDate literal: \(value)") }
        self = date
    }
}

extension LocalDate: Codable {
    public init(from decoder: any Decoder) throws {
        let container = try decoder.singleValueContainer()
        let raw = try container.decode(String.self)
        guard let date = LocalDate(parsing: raw) else {
            throw DecodingError.dataCorruptedError(in: container, debugDescription: "Invalid LocalDate: \(raw)")
        }
        self = date
    }

    public func encode(to encoder: any Encoder) throws {
        var container = encoder.singleValueContainer()
        try container.encode(description)
    }
}
