#if DEBUG
import SyncdayCore

/// Shared plans that overlap the personal week the way real ones do.
public let sampleGroupEvents: [SampleEvent] = [
    SampleEvent("Drive", title: "School run", start: "07:45", minutes: 30, freq: .weekly, weekdays: workdays, group: .family),
    SampleEvent(
        "Drive", title: "Pick up the kids", start: "15:30", minutes: 30, freq: .weekly,
        weekdays: [.monday, .wednesday, .friday], group: .family
    ),
    SampleEvent(
        "Dinner", title: "Family dinner", start: "18:30", minutes: 60, freq: .weekly, weekdays: [.sunday, .saturday],
        group: .family
    ),
    SampleEvent(
        "Break", title: "Groceries", start: "10:00", minutes: 60, freq: .weekly, weekdays: [.saturday],
        checklist: ["Milk", "Bread", "Vegetables", "Coffee"], group: .family
    ),
    SampleEvent("Meeting", title: "Sprint planning", start: "10:00", minutes: 60, freq: .weekly, weekdays: [.monday], group: .team),
    SampleEvent("Meeting", title: "1:1 with Petra", start: "11:00", minutes: 30, freq: .weekly, weekdays: [.wednesday], group: .team),
    SampleEvent(
        "Meeting", title: "Design review", start: "13:30", minutes: 45, freq: .weekly, weekdays: [.tuesday, .thursday],
        group: .team
    ),
    SampleEvent("Meeting", title: "Release sync", start: "14:00", minutes: 30, freq: .weekly, weekdays: [.thursday], group: .team),
    SampleEvent(
        "Meeting", title: "Client call", start: "16:00", minutes: 45, freq: .weekly, weekdays: [.thursday], priority: .high,
        group: .team
    ),
    SampleEvent("Lunch", title: "Team lunch", start: "12:30", minutes: 60, freq: .weekly, weekdays: [.friday], group: .team),
    SampleEvent(
        "Run", title: "Interval session", start: "18:30", minutes: 60, freq: .weekly, weekdays: [.tuesday, .thursday],
        group: .club
    ),
    SampleEvent("Run", title: "Long run", start: "08:00", minutes: 90, freq: .weekly, weekdays: [.sunday], group: .club),
]
#endif
