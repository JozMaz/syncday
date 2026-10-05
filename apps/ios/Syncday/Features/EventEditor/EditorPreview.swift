import SyncdayCore
import SyncdayData
import SwiftUI

/// The card exactly as the day will draw it, redrawn with every change.
struct EditorPreview: View {
    let draft: EventDraft
    let activity: Activity?

    var body: some View {
        ZStack {
            EventCard(
                segment: segment, activity: activity, checklist: [], conflictText: nil, hidesGroup: false, going: 0,
                mark: nil, nowProgress: nil, open: {}, toggleDone: {}
            ) {
                EmptyView()
            }
            .id(draft.activityId)
            .transition(.opacity)
        }
        .animation(.easeOut(duration: 0.22), value: draft.activityId)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    private var segment: DaySegment {
        let end = draft.startMinute + draft.durationMin
        let title = draft.title.trimmingCharacters(in: .whitespacesAndNewlines)
        return DaySegment(
            key: "preview", occurrenceKey: "preview", ruleId: "preview", activityId: draft.activityId,
            date: draft.startDate, occurrenceDate: draft.startDate, startMinute: draft.startMinute,
            endMinute: min(end, minutesPerDay), title: title.isEmpty ? nil : title, priority: draft.priority,
            groupId: draft.groupId, assigneeId: draft.assigneeId, continuesToNextDay: end > minutesPerDay
        )
    }
}
