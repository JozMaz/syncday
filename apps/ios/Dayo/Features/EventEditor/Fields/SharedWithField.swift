import DayoCore
import SwiftUI

/// Where the event lives. Only groups the viewer may write to are offered, so
/// the picker cannot produce an event the server would refuse.
struct SharedWithField: View {
    @Environment(Directory.self) private var directory
    let groupId: Id?
    let select: (Id?) -> Void

    var body: some View {
        if !directory.writable.isEmpty {
            Section("Shared with") {
                Picker("Shared with", selection: Binding(get: { groupId }, set: { select($0) })) {
                    Text("Only me").tag(Id?.none)
                    ForEach(directory.writable) { summary in
                        Text(summary.group.name).tag(Id?.some(summary.id))
                    }
                }
                .pickerStyle(.menu)
            }
            .themedRows()
            .sensoryFeedback(.selection, trigger: groupId)
        }
    }
}
