import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// Lead times before the start, any number of them, or none at all.
struct ReminderField: View {
    @Binding var reminders: [ReminderSpec]
    @State private var blocked: SystemPermission?

    var body: some View {
        let selected = Set(reminders.filter { $0.anchor == .start }.map(\.offsetMin))
        Section {
            WrapLayout {
                ChoiceChip("None", selected: selected.isEmpty) { emit([]) }
                ForEach(visibleReminderOffsets(Array(selected)), id: \.self) { offset in
                    ChoiceChip(verbatim: formatReminderOffset(offset), selected: selected.contains(offset)) {
                        emit(selected.symmetricDifference([offset]))
                    }
                }
            }
            .padding(.vertical, Spacing.xs)
        } header: {
            Text("Reminders")
        } footer: {
            Text("Reminders are timed from when the event starts.")
        }
        .themedRows()
        .permissionAlert($blocked)
    }

    private func emit(_ offsets: Set<Int>) {
        reminders = offsets.sorted().map { ReminderSpec(anchor: .start, offsetMin: $0) }
        guard !offsets.isEmpty else { return }
        Task { if await SystemPermission.askForNotifications() == .blocked { blocked = .notifications } }
    }
}
