import SyncdayCore
import SwiftUI

/// The editor on its own sheet. The event's detail pushes `EventEditorForm`
/// inside its own stack instead.
struct EventEditorScreen: View {
    enum Mode: Hashable { case new(NewEventSeed), edit(ruleId: Id, date: LocalDate) }
    let mode: Mode

    var body: some View {
        NavigationStack {
            EventEditorForm(mode: mode)
        }
    }
}
