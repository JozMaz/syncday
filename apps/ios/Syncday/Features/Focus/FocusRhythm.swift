import SyncdayCore
import Foundation

struct FocusPreset: Identifiable, Hashable {
    let id: String
    let config: FocusConfig

    var label: String { "\(config.focusMin) / \(config.breakMin)" }

    static let all = [
        FocusPreset(id: "classic", config: FocusConfig(focusMin: 25, breakMin: 5, longBreakMin: 15, rounds: 4)),
        FocusPreset(id: "deep", config: FocusConfig(focusMin: 50, breakMin: 10, longBreakMin: 20, rounds: 3)),
        FocusPreset(id: "sprint", config: FocusConfig(focusMin: 15, breakMin: 3, longBreakMin: 10, rounds: 4)),
    ]
}

/// Rounds with breaks from a preset, or one unbroken stretch.
enum FocusRhythm: Hashable {
    case preset(FocusPreset)
    case noBreaks

    static let options = FocusPreset.all.map(FocusRhythm.preset) + [.noBreaks]
}

/// How long an unbroken stretch runs: to the end of the event, or a set length.
enum FocusLength: Hashable {
    case untilEnd
    case minutes(Int)

    static let fixed = [30, 60, 90].map(FocusLength.minutes)
}
