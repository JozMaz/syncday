import SyncdayCore
import Foundation

extension Weekday {
    /// The week as the person's calendar lays it out, starting from `start`.
    public static func ordered(from start: Weekday = .monday) -> [Weekday] {
        (0..<7).map { Weekday(rawValue: (start.rawValue + $0) % 7)! }
    }

    public var shortName: String { Calendar.current.shortWeekdaySymbols[rawValue] }
    public var longName: String { Calendar.current.weekdaySymbols[rawValue] }
    public var letter: String { Calendar.current.veryShortStandaloneWeekdaySymbols[rawValue] }
}

extension WeekdayMask {
    /// "Every day", "Weekdays", or the days themselves: "Mon, Wed, Fri".
    public func describe(from start: Weekday = .monday) -> String {
        switch self {
        case .all: String(localized: "Every day")
        case .workdays: String(localized: "Weekdays")
        case .weekend: String(localized: "Weekends")
        default: Weekday.ordered(from: start).filter(contains).map(\.shortName).joined(separator: ", ")
        }
    }
}
