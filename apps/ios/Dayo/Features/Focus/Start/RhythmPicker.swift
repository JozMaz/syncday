import DayoCore
import DayoUI
import SwiftUI

/// The presets and "No breaks", and for an unbroken stretch, how long it runs.
struct RhythmPicker: View {
    @Environment(\.theme) private var theme
    @Binding var rhythm: FocusRhythm
    @Binding var length: FocusLength
    /// Local time the event ends, offered first when the session belongs to one.
    let endMinute: Minutes?

    var body: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            SectionLabel("Rhythm")
            VStack(spacing: Spacing.md) {
                Picker("Rhythm", selection: $rhythm.animation(.snappy)) {
                    ForEach(FocusRhythm.options, id: \.self) { option in
                        Text(label(of: option)).tag(option)
                    }
                }
                if rhythm == .noBreaks {
                    Picker("Length", selection: $length) {
                        ForEach(lengths, id: \.self) { option in
                            Text(label(of: option)).tag(option)
                        }
                    }
                    .transition(.move(edge: .top).combined(with: .opacity))
                }
            }
            .pickerStyle(.segmented)
            .labelsHidden()
            .padding(Spacing.md)
            .background(theme.surface, in: .rect(cornerRadius: Radius.lg))
            .clipped()
        }
        .sensoryFeedback(.selection, trigger: rhythm)
        .sensoryFeedback(.selection, trigger: length)
    }

    private var lengths: [FocusLength] {
        (endMinute == nil ? [] : [.untilEnd]) + FocusLength.fixed
    }

    private func label(of rhythm: FocusRhythm) -> String {
        switch rhythm {
        case .preset(let preset): preset.label
        case .noBreaks: String(localized: "No breaks")
        }
    }

    private func label(of length: FocusLength) -> String {
        switch length {
        case .untilEnd: String(localized: "Until \(formatMinutes(endMinute ?? 0))")
        case .minutes(let minutes): String(localized: "\(minutes) min")
        }
    }
}
