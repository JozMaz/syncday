import DayoCore
import DayoData
import SwiftUI

/// A card with its actions in the system menu on a long press. Marking is open
/// to anyone; changing a shared event waits for the event screens.
struct EventRow: View {
    @Environment(AppEnvironment.self) private var environment
    @State private var confirmingDelete = false
    let segment: DaySegment
    let day: DaySnapshot
    let conflicts: [DaySegment]?
    let today: LocalDate
    let nowMinute: Minutes

    private var mark: MarkOutcome? { day.mark(of: segment) }
    private var markable: Bool { segment.occurrenceDate <= today }
    private var personal: Bool { segment.groupId == nil }
    private var repeats: Bool { day.rules[segment.ruleId].map { $0.freq != .none } ?? false }

    var body: some View {
        EventCard(
            segment: segment,
            activity: day.activities[segment.activityId],
            checklist: day.checklist(for: segment),
            conflictText: day.conflictText(conflicts),
            groupName: segment.groupId.flatMap { day.groupNames[$0] },
            mark: mark,
            nowProgress: nowProgress,
            toggleDone: markable ? { setMark(mark == .done ? nil : .done) } : nil
        )
        .contextMenu { menu }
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

    @ViewBuilder
    private var menu: some View {
        if markable {
            if mark == nil {
                Button("Mark done", systemImage: "checkmark.circle") { setMark(.done) }
                Button("Didn't happen", systemImage: "xmark.circle") { setMark(.skipped) }
            } else {
                Button("Not done", systemImage: "arrow.uturn.backward") { setMark(nil) }
            }
        }
        Button(personal ? "Duplicate" : "Copy to my schedule", systemImage: "plus.square.on.square") {
            Task { _ = try? await RuleRepository(environment.database).duplicate(segment.ruleId, on: segment.occurrenceDate) }
        }
        if personal {
            if repeats {
                Button("Skip this day", systemImage: "calendar.badge.minus") {
                    Task { _ = try? await OverrideRepository(environment.database).cancel(segment.ruleId, on: segment.occurrenceDate) }
                }
            }
            Button("Delete", systemImage: "trash", role: .destructive) { confirmingDelete = true }
        }
    }

    private func setMark(_ outcome: MarkOutcome?) {
        let marks = MarkRepository(environment.database)
        let (ruleId, date) = (segment.ruleId, segment.occurrenceDate)
        Task {
            if let outcome {
                try? await marks.mark(ruleId, on: date, outcome)
            } else {
                try? await marks.clear(ruleId, on: date)
            }
        }
    }
}
