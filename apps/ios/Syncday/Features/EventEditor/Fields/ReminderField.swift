import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// Lead times before the start, any number of them, or none at all.
struct ReminderField: View {
    @Binding var reminders: [ReminderSpec]

    var body: some View {
        let selected = Set(reminders.filter { $0.anchor == .start }.map(\.offsetMin))
        Section {
            WrapLayout {
                ChoiceChip("None", selected: selected.isEmpty) { emit([]) }
                ForEach(visibleReminderOffsets(Array(selected)), id: \.self) { offset in
                    ChoiceChip(formatReminderOffset(offset), selected: selected.contains(offset)) {
                        emit(selected.symmetricDifference([offset]))
                    }
                }
            }
            .padding(.vertical, Spacing.xs)
        } header: {
            Text("Reminders")
        } footer: {
            Text("Reminders fire relative to the start of the block.")
        }
        .themedRows()
    }

    private func emit(_ offsets: Set<Int>) {
        reminders = offsets.sorted().map { ReminderSpec(anchor: .start, offsetMin: $0) }
    }
}
