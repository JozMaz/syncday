import SyncdayCore
import SyncdayData
import SwiftUI

/// Keeps the event and its day live from the store and shows the detail, or
/// says so once the event is gone.
struct EventDetailView: View {
    @Environment(Directory.self) private var directory
    @State private var event: EventSnapshot?
    @State private var day = DaySnapshot()
    let ruleId: Id
    let date: LocalDate
    let open: (EventRoute) -> Void

    var body: some View {
        let (ruleId, date) = (ruleId, date)
        let detail = event.flatMap { EventDetail($0, date: date) }
        let editable = detail.map { directory.canEdit($0.rule) } ?? false

        Group {
            if let event, let detail {
                EventDetailForm(
                    detail: detail, event: event, overlaps: EventOverlaps(day, ruleId: ruleId), editable: editable,
                    open: open
                )
            } else if event != nil {
                ContentUnavailableView("This event no longer exists.", systemImage: "calendar.badge.exclamationmark")
            } else {
                ProgressView()
            }
        }
        .navigationTitle("")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            // Without the right to change it there is nothing for the pen to
            // open, and offering it would only produce a rejected write.
            if let detail, editable {
                ToolbarItem(placement: .primaryAction) {
                    Button("Edit", systemImage: "pencil") { open(.edit(ruleId: ruleId, date: detail.date)) }
                        .buttonStyle(.glassProminent)
                }
            }
        }
        .live($event, id: ruleId) { db in try EventSnapshot.fetch(db, ruleId: ruleId) }
        .live($day, id: date) { db in try DaySnapshot.fetch(db, on: date) }
    }
}
