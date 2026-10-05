import SyncdayCore
import SyncdayData
import SwiftUI

/// A card that opens the event on a tap, with its actions in the system menu on
/// a long press.
struct EventRow: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Router.self) private var router
    @Environment(Directory.self) private var directory
    @State private var confirmingDelete = false
    let segment: DaySegment
    let day: DaySnapshot
    let conflicts: [DaySegment]?
    let today: LocalDate
    let nowMinute: Minutes
    /// How many said they are going, for a group event.
    let going: Int
    let hidesGroup: Bool

    /// False for a day still ahead: nothing there can be done yet.
    private var markable: Bool { segment.occurrenceDate <= today }
    private var repeats: Bool { day.rules[segment.ruleId].map { $0.freq != .none } ?? false }

    var body: some View {
        DoneToggle(segment: segment, stored: day.mark(of: segment)) { mark, setMark in
            EventCard(
                segment: segment,
                activity: day.activities[segment.activityId],
                checklist: day.checklist(for: segment),
                conflictText: day.conflictText(conflicts),
                hidesGroup: hidesGroup,
                going: going,
                mark: mark,
                nowProgress: nowProgress,
                open: { router.present(.event(ruleId: segment.ruleId, date: segment.occurrenceDate)) },
                toggleDone: markable ? { setMark(mark == .done ? nil : .done) } : nil,
                menu: {
                    EventMenu(
                        segment: segment, title: day.title(of: segment), repeats: repeats,
                        canEdit: directory.canEdit(segment), markable: markable, mark: mark,
                        setMark: setMark, confirmDelete: { confirmingDelete = true }
                    )
                }
            )
        }
        .confirmationDialog("Delete event?", isPresented: $confirmingDelete, titleVisibility: .visible) {
            Button("Delete", role: .destructive) {
                Task { try? await RuleRepository(environment.database).delete(segment.ruleId) }
            }
        } message: {
            Text("This removes it from every day it appears on.")
        }
    }

    private var nowProgress: Double? {
        guard segment.date == today, nowMinute >= segment.startMinute, nowMinute < segment.endMinute else { return nil }
        return Double(nowMinute - segment.startMinute) / Double(segment.endMinute - segment.startMinute)
    }
}
