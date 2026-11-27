#if DEBUG
import SyncdayCore

/// One plan in the sample data: personal when `group` is nil.
public struct SampleEvent: Hashable, Sendable {
    public var activity: String
    public var title: String?
    public var start: String
    public var minutes: DurationMinutes
    public var freq: Frequency
    public var weekdays: [Weekday]
    /// Days from this week's Monday, for one-off events.
    public var dayOffset: Int
    public var priority: Priority
    public var checklist: [String]
    public var notes: String?
    public var group: SampleGroup?

    public init(
        _ activity: String, title: String? = nil, start: String, minutes: DurationMinutes, freq: Frequency,
        weekdays: [Weekday] = [], dayOffset: Int = 0, priority: Priority = .none, checklist: [String] = [],
        notes: String? = nil, group: SampleGroup? = nil
    ) {
        self.activity = activity
        self.title = title
        self.start = start
        self.minutes = minutes
        self.freq = freq
        self.weekdays = weekdays
        self.dayOffset = dayOffset
        self.priority = priority
        self.checklist = checklist
        self.notes = notes
        self.group = group
    }
}

public enum SampleGroup: String, CaseIterable, Sendable {
    case family, team, club

    public var name: String {
        switch self {
        case .family: sampleText("Morgan family")
        case .team: sampleText("Product team")
        case .club: sampleText("Riverside runners")
        }
    }
}
#endif
