import SyncdayCore
import SyncdayData
import SwiftUI

/// The note and checklist. A one-off has a single day, so it never shows the
/// scope switch and always edits the series layer — the same trick `.none`
/// uses elsewhere to avoid a second code path for non-repeating events.
struct DetailsFields: View {
    @Binding var details: EventDetailsDraft
    let freq: Frequency
    let date: LocalDate

    var body: some View {
        let scope = details.editedScope(freq)
        if freq != .none {
            DetailScopePicker(scope: $details.scope, dateLabel: dateLabel)
        }
        Section("Note") {
            NoteField(text: $details[scope].notes)
        }
        .themedRows()
        DraftChecklist(items: $details[scope].checklist)
    }

    private var dateLabel: String {
        toInstant(date, 12 * 60, in: .current).formatted(.dateTime.month(.wide).day())
    }
}
