import DayoCore
import SwiftUI

struct EventEditorScreen: View {
    enum Mode: Hashable { case new(NewEventSeed), edit(ruleId: Id, date: LocalDate) }
    let mode: Mode

    var body: some View {
        ContentUnavailableView("Coming soon", systemImage: "hammer")
    }
}
