import SyncdayCore
import SyncdayUI
import SwiftUI

/// Exactly which stretch two events share. A clash covering all of the other
/// event need not repeat its times.
struct OverlapPill: View {
    @Environment(\.theme) private var theme
    let window: OverlapWindow
    let event: DaySegment

    var body: some View {
        let duration = formatDuration(window.minutes)
        let whole = window.startMinute == event.startMinute && window.endMinute == event.endMinute
        Label {
            if whole {
                Text("Overlaps the whole time · \(duration)")
            } else {
                Text("Overlaps \(formatRange(window.startMinute, window.endMinute)) · \(duration)")
            }
        } icon: {
            Image(systemName: "exclamationmark.triangle.fill").font(.system(size: 10, weight: .semibold))
        }
        .labelStyle(.compact)
        .textVariant(.caption)
        .foregroundStyle(theme.danger)
        .padding(.horizontal, Spacing.sm)
        .frame(height: 22)
        .background(theme.danger.opacity(0.12), in: .capsule)
    }
}
