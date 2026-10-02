import DayoCore
import DayoUI
import SwiftUI

/// Ready-made goals to start from; picking one fills in the whole form.
struct HabitPresetPicker: View {
    @Environment(\.theme) private var theme
    let selected: String
    let pick: (HabitDraft) -> Void

    var body: some View {
        ScrollView(.horizontal) {
            HStack(spacing: Spacing.sm) {
                ForEach(habitPresets, id: \.name) { preset in
                    Pill(
                        LocalizedStringKey(preset.name), symbol: preset.symbol, ramp: theme.ramp(preset.color),
                        active: preset.name == selected
                    ) { pick(preset) }
                }
            }
            .padding(.vertical, Spacing.xs)
        }
        .scrollIndicators(.hidden)
        .contentMargins(.horizontal, Spacing.gutter, for: .scrollContent)
        .listRowInsets(EdgeInsets())
    }
}
