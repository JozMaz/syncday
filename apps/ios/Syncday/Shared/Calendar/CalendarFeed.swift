import EventKit
import Foundation
import Observation
import SyncdayCore
import SyncdayData

/// The iPhone's own calendars, shown in Today beside the plans. Read only,
/// kept on this iPhone, never synced and never shared with groups. Off until
/// the person turns it on, and which calendars show is theirs to choose.
@MainActor
@Observable
final class CalendarFeed {
    struct Choice: Identifiable, Hashable {
        let id: String
        let title: String
        let account: String
        let colorHex: String
        let isShown: Bool
        /// Birthdays and subscribed calendars, listed after the person's own accounts.
        var isExtra = false
    }

    struct Day: Hashable {
        var timed: [CalendarBlock] = []
        var allDay: [CalendarAllDay] = []
    }

    private static let enabledKey = "calendar.enabled"
    private static let hiddenKey = "calendar.hidden"
    private static let askedKey = "calendar.asked"

    @ObservationIgnored private let store = EKEventStore()
    @ObservationIgnored private let storage: any KeyValueStore
    private(set) var isOn: Bool
    /// Whether onboarding has offered calendars, so the step comes once.
    private(set) var hasAsked: Bool
    private(set) var hidden: Set<String>
    /// Bumped whenever events or the chosen calendars change, so what shows them reloads.
    private(set) var revision = 0

    init(storage: any KeyValueStore) {
        self.storage = storage
        isOn = storage.string(forKey: Self.enabledKey) == "1"
        hasAsked = storage.string(forKey: Self.askedKey) == "1"
        hidden = Set((storage.string(forKey: Self.hiddenKey) ?? "").split(separator: "\n").map(String.init))
        #if DEBUG
        if DemoMode.isOn {
            isOn = DemoCalendar.isOn
            hasAsked = true
        }
        #endif
        NotificationCenter.default.addObserver(forName: .EKEventStoreChanged, object: store, queue: .main) { [weak self] _ in
            MainActor.assumeIsolated { self?.revision += 1 }
        }
    }

    static var hasAccess: Bool {
        #if DEBUG
        if DemoMode.isOn { return DemoCalendar.isOn || DemoCalendar.granted }
        #endif
        return EKEventStore.authorizationStatus(for: .event) == .fullAccess
    }

    var isShowing: Bool {
        _ = revision
        return isOn && Self.hasAccess
    }

    var shownCount: Int { choices.filter(\.isShown).count }

    /// Asks iOS the first time; turned down, it stays off. See `PermissionAnswer`.
    func turnOn() async -> PermissionAnswer {
        markAsked()
        #if DEBUG
        if DemoMode.isOn { DemoCalendar.granted = true }
        #endif
        let answer: PermissionAnswer
        if Self.hasAccess {
            answer = .granted
        } else if EKEventStore.authorizationStatus(for: .event) == .notDetermined {
            answer = (try? await store.requestFullAccessToEvents()) == true ? .granted : .declined
        } else {
            answer = .blocked
        }
        guard answer == .granted else { return answer }
        isOn = true
        storage.set("1", forKey: Self.enabledKey)
        revision += 1
        return answer
    }

    func turnOff() {
        markAsked()
        isOn = false
        storage.set(nil as String?, forKey: Self.enabledKey)
        revision += 1
    }

    func markAsked() {
        hasAsked = true
        storage.set("1", forKey: Self.askedKey)
    }

    /// Access can change in Settings while the app is away.
    func refresh() {
        revision += 1
    }

    var choices: [Choice] {
        _ = revision
        guard Self.hasAccess else { return [] }
        #if DEBUG
        if DemoMode.isOn { return DemoCalendar.choices(hidden: hidden) }
        #endif
        return store.calendars(for: .event)
            .map { calendar in
                Choice(
                    id: calendar.calendarIdentifier, title: calendar.title, account: calendar.source?.title ?? "",
                    colorHex: hex(calendar.cgColor), isShown: !hidden.contains(calendar.calendarIdentifier),
                    isExtra: calendar.type == .birthday || calendar.type == .subscription
                )
            }
            .sorted { ($0.isExtra ? 1 : 0, $0.account, $0.title) < ($1.isExtra ? 1 : 0, $1.account, $1.title) }
    }

    func setShown(_ id: String, _ shown: Bool) {
        if shown { hidden.remove(id) } else { hidden.insert(id) }
        storage.set(hidden.sorted().joined(separator: "\n"), forKey: Self.hiddenKey)
        revision += 1
    }

    /// One day's events from the chosen calendars: those with hours for the
    /// timeline, and the all-day ones, such as birthdays, for above it.
    func day(_ date: LocalDate) -> Day {
        _ = revision
        guard isShowing else { return Day() }
        #if DEBUG
        if DemoMode.isOn { return DemoCalendar.day(date, hidden: hidden) }
        #endif
        let calendars = store.calendars(for: .event).filter { !hidden.contains($0.calendarIdentifier) }
        guard !calendars.isEmpty else { return Day() }
        let zone = TimeZone.current
        let predicate = store.predicateForEvents(
            withStart: toInstant(date, 0, in: zone), end: toInstant(date.adding(days: 1), 0, in: zone), calendars: calendars
        )
        var day = Day()
        for event in store.events(matching: predicate) {
            let id = event.calendarItemIdentifier + "@" + String(Int(event.startDate.timeIntervalSince1970))
            let title = event.title.flatMap { $0.isEmpty ? nil : $0 } ?? String(localized: "Busy")
            let name = event.calendar.title
            let color = hex(event.calendar.cgColor)
            if let block = calendarBlock(
                id: id, title: title, calendarName: name, colorHex: color, start: event.startDate, end: event.endDate,
                isAllDay: event.isAllDay, on: date, in: zone
            ) {
                day.timed.append(block)
            } else if let allDay = calendarAllDay(
                id: id, title: title, calendarName: name, colorHex: color, start: event.startDate, end: event.endDate,
                isAllDay: event.isAllDay, isBirthday: event.calendar.type == .birthday, on: date, in: zone
            ) {
                day.allDay.append(allDay)
            }
        }
        day.timed.sort { ($0.startMinute, $0.title) < ($1.startMinute, $1.title) }
        day.allDay.sort { ($0.isBirthday ? 0 : 1, $0.title) < ($1.isBirthday ? 0 : 1, $1.title) }
        return day
    }
}

private func hex(_ color: CGColor?) -> String {
    guard let rgb = color?.converted(to: CGColorSpace(name: CGColorSpace.sRGB)!, intent: .defaultIntent, options: nil),
          let parts = rgb.components, parts.count >= 3
    else { return "#8E8E93" }
    let byte = { (value: CGFloat) in Int((min(max(value, 0), 1) * 255).rounded()) }
    return String(format: "#%02X%02X%02X", byte(parts[0]), byte(parts[1]), byte(parts[2]))
}
