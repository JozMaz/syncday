import SyncdayCore
import SyncdayData
import SwiftUI

/// Start, end, length and day. Moving the end changes the length; an end before
/// the start runs the block past midnight.
struct WhenSection: View {
    @Binding var draft: EventDraft
    let conflictText: String?

    var body: some View {
        Section {
            DatePicker("Starts", selection: $draft.startMinute.clockTime, displayedComponents: .hourAndMinute)
            DatePicker("Ends", selection: end.clockTime, displayedComponents: .hourAndMinute)
            DurationChips(duration: $draft.durationMin)
            DatePicker("Date", selection: $draft.startDate.calendarDay, displayedComponents: .date)
        } header: {
            Text("When")
        } footer: {
            ConflictNote(text: conflictText)
        }
        .themedRows()
    }

    private var end: Binding<Minutes> {
        Binding(get: { draft.endMinute }, set: { draft.setEnd($0) })
    }
}

/// Wall-clock values as the `Date`s the system pickers want, always in the
/// device's own zone.
private extension Binding where Value == Minutes {
    /// Pinned to a day without a clock change, so every minute exists on it.
    static var anchor: LocalDate { "2026-01-15" }

    var clockTime: Binding<Date> {
        Binding<Date>(
            get: { toInstant(Self.anchor, wrappedValue, in: .current) },
            set: { wrappedValue = minuteOfDay(in: .current, now: $0) }
        )
    }
}

private extension Binding where Value == LocalDate {
    var calendarDay: Binding<Date> {
        Binding<Date>(
            get: { toInstant(wrappedValue, 12 * 60, in: .current) },
            set: { wrappedValue = today(in: .current, now: $0) }
        )
    }
}
