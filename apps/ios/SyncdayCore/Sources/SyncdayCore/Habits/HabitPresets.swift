import Foundation
/// Preset names are saved as the habit's own name, so they are written in the
/// person's language at the moment they pick one.
public let waterPreset = HabitDraft(
    name: String(localized: "Water", comment: "A habit preset's name, saved as the new habit's name"), symbol: "drop.fill", color: .sky, kind: .water, unit: .ml,
    target: 2000, step: 250, remindEveryMin: 90, windowFrom: 480, windowTo: 1260
)

public let habitPresets: [HabitDraft] = [
    waterPreset,
    HabitDraft(
        name: String(localized: "Steps", comment: "A habit preset's name, saved as the new habit's name"), symbol: "figure.walk", color: .green, kind: .counter, unit: .steps,
        target: 8000, step: 1000, windowFrom: 480, windowTo: 1260
    ),
    HabitDraft(
        name: String(localized: "Reading", comment: "A habit preset's name, saved as the new habit's name"), symbol: "book.fill", color: .amber, kind: .counter, unit: .pages,
        target: 20, step: 5, windowFrom: 1140, windowTo: 1320
    ),
    HabitDraft(
        name: String(localized: "Meditation", comment: "A habit preset's name, saved as the new habit's name"), symbol: "brain.head.profile", color: .violet, kind: .counter, unit: .min,
        target: 10, step: 5, windowFrom: 420, windowTo: 1320
    ),
    HabitDraft(
        name: String(localized: "Stretch", comment: "A habit preset's name, saved as the new habit's name"), symbol: "figure.flexibility", color: .mint, kind: .check, unit: .times,
        target: 1, step: 1, windowFrom: 480, windowTo: 1260
    ),
]
