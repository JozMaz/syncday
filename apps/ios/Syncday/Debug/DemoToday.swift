import SyncdayCore
import Foundation

/// Demo mode can open Today on another day (`SYNCDAY_DEMO_DAY`, days from today),
/// pin the clock (`SYNCDAY_DEMO_MINUTE`, minutes past midnight), and start the
/// list or a form scrolled to its end or middle (`SYNCDAY_DEMO_SCROLL=end|middle`). Release builds ignore all three.
enum DemoToday {
    static var selection: LocalDate? {
        days.map { today(in: .current).adding(days: $0) }
    }

    static func moment(_ moment: Moment) -> Moment {
        guard let minute = value("SYNCDAY_DEMO_MINUTE").flatMap(Int.init) else { return moment }
        return Moment(date: moment.date, minute: minute)
    }

    static var scrollsToEnd: Bool { value("SYNCDAY_DEMO_SCROLL") == "end" }

    /// The row a form scrolls to once open: `middle` or `end`.
    static var scrollTarget: String? { value("SYNCDAY_DEMO_SCROLL") }

    /// How far down, in points, the open list or form is scrolled (`SYNCDAY_DEMO_OFFSET`).
    static var scrollOffset: CGFloat? { value("SYNCDAY_DEMO_OFFSET").flatMap(Double.init).map { CGFloat($0) } }

    private static var days: Int? { value("SYNCDAY_DEMO_DAY").flatMap(Int.init) }

    private static func value(_ key: String) -> String? {
        #if DEBUG
        guard DemoMode.isOn, let value = ProcessInfo.processInfo.environment[key], !value.isEmpty else { return nil }
        return value
        #else
        nil
        #endif
    }
}
