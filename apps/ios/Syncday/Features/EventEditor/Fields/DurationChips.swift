import SyncdayCore
import SyncdayUI
import SwiftUI

/// The common lengths one tap away; anything else is set with the end time.
struct DurationChips: View {
    private static let presets: [DurationMinutes] = [15, 30, 45, 60, 90, 120]
    @Binding var duration: DurationMinutes

    var body: some View {
        ScrollView(.horizontal) {
            HStack(spacing: Spacing.sm) {
                ForEach(Self.presets, id: \.self) { minutes in
                    ChoiceChip(verbatim: formatDuration(minutes), selected: minutes == duration, look: .filled) {
                        duration = minutes
                    }
                }
            }
            .padding(.horizontal, Spacing.gutter)
            .padding(.vertical, Spacing.md)
        }
        .scrollIndicators(.hidden)
        .listRowInsets(EdgeInsets())
    }
}
