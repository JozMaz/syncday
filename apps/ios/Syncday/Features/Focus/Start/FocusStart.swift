import SyncdayCore
import SyncdayUI
import SwiftUI

/// Choosing a rhythm before the clock starts.
struct FocusStart: View {
    /// Shorter than this and running to the event's end is not worth offering.
    private static let minimumUntilEnd: TimeInterval = 5 * 60

    let meta: FocusMeta
    let start: (FocusConfig) -> Void
    private let endMinute: Minutes?
    @State private var rhythm = FocusRhythm.launch
    @State private var length: FocusLength

    init(meta: FocusMeta, start: @escaping (FocusConfig) -> Void) {
        self.meta = meta
        self.start = start
        endMinute = Self.endMinute(of: meta)
        _length = State(initialValue: endMinute == nil ? .minutes(60) : .untilEnd)
    }

    var body: some View {
        ScrollView {
            VStack(spacing: Spacing.xl) {
                FocusHeader(meta: meta)
                RhythmPicker(rhythm: $rhythm, length: $length, endMinute: endMinute)
                FilledButton("Start focusing") { start(config) }
            }
            .padding(.horizontal, Spacing.gutter)
            .padding(.vertical, Spacing.xl)
        }
    }

    private var config: FocusConfig {
        switch (rhythm, length) {
        case (.preset(let preset), _): preset.config
        case (.noBreaks, .minutes(let minutes)): .continuous(Double(minutes))
        case (.noBreaks, .untilEnd): .continuous((meta.endsAt ?? .now).timeIntervalSinceNow / 60)
        }
    }

    private static func endMinute(of meta: FocusMeta) -> Minutes? {
        guard let endsAt = meta.endsAt, endsAt.timeIntervalSinceNow >= minimumUntilEnd else { return nil }
        return minuteOfDay(in: .current, now: endsAt)
    }
}
