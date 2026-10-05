import SyncdayCore
import SyncdayData
import SwiftUI

/// The long-press actions on a card. Marks are private, so even a read-only
/// member of the group can tick an event off for themselves; without the right
/// to edit, the only other thing left is taking a personal copy.
struct EventMenu: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Router.self) private var router
    let segment: DaySegment
    let title: String?
    let repeats: Bool
    let canEdit: Bool
    /// False for a day not yet reached, which leaves the marking entries out.
    let markable: Bool
    let mark: MarkOutcome?
    let setMark: (MarkOutcome?) -> Void
    let confirmDelete: () -> Void

    var body: some View {
        Section(title ?? String(localized: "Untitled")) {
            if markable { marking }
            if canEdit {
                Button("Edit", systemImage: "pencil") {
                    router.present(.editEvent(ruleId: segment.ruleId, date: segment.occurrenceDate))
                }
                Button("Duplicate", systemImage: "plus.square.on.square", action: duplicate)
                // On a one-off, skipping the day would be a second delete.
                if repeats {
                    Button("Skip this day", systemImage: "calendar.badge.minus", action: skip)
                }
                Button("Delete", systemImage: "trash", role: .destructive, action: confirmDelete)
            } else {
                Button("Copy to my schedule", systemImage: "plus.square.on.square", action: duplicate)
            }
        }
    }

    @ViewBuilder
    private var marking: some View {
        if mark == nil {
            Button("Mark done", systemImage: "checkmark.circle") { setMark(.done) }
            Button("Didn't happen", systemImage: "xmark.circle") { setMark(.skipped) }
        } else {
            Button("Not done", systemImage: "arrow.uturn.backward") { setMark(nil) }
        }
    }

    /// A copy always lands in the viewer's own schedule, never back in the group.
    private func duplicate() {
        let rules = RuleRepository(environment.database)
        let (ruleId, date) = (segment.ruleId, segment.occurrenceDate)
        Task { _ = try? await rules.duplicate(ruleId, on: date, groupId: nil) }
    }

    private func skip() {
        let overrides = OverrideRepository(environment.database)
        let (ruleId, date) = (segment.ruleId, segment.occurrenceDate)
        Task { _ = try? await overrides.cancel(ruleId, on: date) }
    }
}
