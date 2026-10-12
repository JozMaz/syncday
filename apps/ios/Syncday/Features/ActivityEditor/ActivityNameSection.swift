import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// The name, with a warning and a way across when another activity in the
/// same library already has it, plus the length and picker settings.
struct ActivityNameSection: View {
    @Environment(AppEnvironment.self) private var environment
    @SwiftUI.FocusState private var focused: Bool
    @Binding var name: String
    let isNew: Bool
    /// Nil while creating, and for the moment before an existing one loads.
    let activity: Activity?
    let duplicate: Activity?
    let editable: Bool
    let openDuplicate: (Activity) -> Void

    var body: some View {
        Section {
            TextField("Activity name", text: $name)
                .characterLimit(TextLimit.name, of: $name)
                .focused($focused)
                .submitLabel(.done)
                .disabled(!editable)
                .task { focused = isNew }
            if let duplicate {
                DisclosureRow(String(localized: "Open \(duplicate.name)")) { openDuplicate(duplicate) }
            }
            LabeledContent(
                "Default length", value: formatDuration(activity?.defaultDurationMin ?? ActivityForm.defaultDurationMin)
            )
            if let activity {
                Toggle("Show in picker", isOn: .shownInPicker(activity, in: environment.database)).disabled(!editable)
            }
        } header: {
            Text("Name")
        } footer: {
            if let duplicate { Text(warning(duplicate)) }
        }
        .themedRows()
        .animation(.default, value: duplicate?.id)
    }

    private func warning(_ duplicate: Activity) -> String {
        duplicate.isArchived
            ? String(localized: "You already have \(duplicate.name), hidden from the picker. Open it to show it again.")
            : String(localized: "You already have an activity called \(duplicate.name).")
    }
}
