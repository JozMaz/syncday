import SyncdayCore
import SyncdayUI
import SwiftUI

/// Ready-made goals to start from; picking one fills in the whole form. The
/// pills sit on the page and scroll out to its edge rather than being cut off
/// by a card's rounded corner.
struct HabitPresetPicker: View {
    @Environment(\.theme) private var theme
    let selected: String
    let pick: (HabitDraft) -> Void

    var body: some View {
        ChipRow {
            ForEach(habitPresets, id: \.name) { preset in
                Pill(
                    LocalizedStringKey(preset.name), symbol: preset.symbol, ramp: theme.ramp(preset.color),
                    active: preset.name == selected, size: .regular, feedback: .selection
                ) { pick(preset) }
            }
        }
        .bareRow()
    }
}
