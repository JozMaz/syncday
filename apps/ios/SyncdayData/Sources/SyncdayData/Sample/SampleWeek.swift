#if DEBUG
import SyncdayCore

/// An ordinary week: work on weekdays, training three times, a few one-offs.
public let sampleWeek: [SampleEvent] = [
    SampleEvent("Sleep", start: "23:00", minutes: 480, freq: .daily),
    SampleEvent("Breakfast", start: "07:15", minutes: 30, freq: .daily),
    SampleEvent("Work", start: "09:00", minutes: 480, freq: .weekly, weekdays: workdays),
    SampleEvent("Lunch", start: "12:30", minutes: 45, freq: .weekly, weekdays: workdays),
    SampleEvent("Meeting", title: "Team stand-up", start: "09:30", minutes: 15, freq: .weekly, weekdays: workdays),
    SampleEvent(
        "Gym", start: "18:00", minutes: 75, freq: .weekly, weekdays: [.monday, .wednesday, .friday],
        checklist: ["Warm up", "Squats 5×5", "Stretch"]
    ),
    SampleEvent("Run", start: "08:30", minutes: 45, freq: .weekly, weekdays: [.saturday]),
    SampleEvent("Study", title: "Spanish", start: "19:30", minutes: 45, freq: .weekly, weekdays: [.tuesday, .thursday]),
    SampleEvent("Dinner", start: "19:00", minutes: 45, freq: .daily),
    SampleEvent(
        "Meeting", title: "Quarterly review", start: "14:00", minutes: 90, freq: .none, dayOffset: 3, priority: .high,
        checklist: ["Slides", "Numbers from finance", "Book the room"], notes: reviewNote
    ),
    SampleEvent("Drive", title: "Visit parents", start: "10:00", minutes: 120, freq: .none, dayOffset: 6),
    SampleEvent("Focus", title: "Deep work", start: "15:00", minutes: 90, freq: .weekly, weekdays: [.monday, .wednesday]),
]

/// Share of past days each habit hit its goal, so streaks and misses both show.
public let sampleHabits: [(name: String, symbol: String, hitRate: Double)] = [
    ("Water", "drop.fill", 0.85),
    ("Steps", "figure.walk", 0.6),
    ("Reading", "book.fill", 0.7),
]

let workdays: [Weekday] = [.monday, .tuesday, .wednesday, .thursday, .friday]

/// A formatted note, so the editor has every kind of formatting to show.
private let reviewNote = RichNote(blocks: [
    RichBlock(text: sampleText("Agenda"), style: .heading),
    RichBlock(runs: [
        RichRun(sampleText("Keep it to ")), RichRun(sampleText("one hour"), bold: true), RichRun(sampleText(" and end with ")),
        RichRun(sampleText("decisions"), underline: true, color: .red), RichRun("."),
    ]),
    RichBlock(text: sampleText("Numbers from last quarter"), list: .number),
    RichBlock(text: sampleText("Revenue by region"), list: .bullet, indent: 1),
    RichBlock(text: sampleText("Hiring plan"), list: .number),
    RichBlock(text: sampleText("Open questions"), style: .subheading),
    RichBlock(runs: [RichRun(sampleText("Do we move the launch?"), highlight: .mint)]),
    RichBlock(text: "git log --since=\"3 months ago\"", style: .code),
]).storage
#endif
