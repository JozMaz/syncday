import DayoCore
import DayoUI
import SwiftUI

struct EventCard: View {
    @Environment(\.theme) private var theme
    let segment: DaySegment
    let activity: Activity?
    let checklist: [ChecklistItem]
    let conflictText: String?
    /// Inside one group's view its name on every card would only repeat itself.
    let groupName: String?
    let mark: MarkOutcome?
    /// How far through the event we are, when it is the one happening now.
    let nowProgress: Double?
    /// Left out for a day still ahead: nothing there can be done yet.
    var toggleDone: (() -> Void)?

    private var duration: Int { segment.endMinute - segment.startMinute }

    var body: some View {
        let ramp = theme.ramp(activity?.color ?? .graphite)
        let style = CardStyle(ramp, priority: segment.priority, mark: mark, isNow: nowProgress != nil)
        let preview = checklistPreview(checklist, durationMin: duration)

        HStack(alignment: .top, spacing: Spacing.sm) {
            TimeRail(segment: segment, tint: Color(ramp.base))
            HStack(spacing: 0) {
                Rectangle().fill(Color(ramp.base)).frame(width: CardLayout.stripeWidth)
                VStack(alignment: .leading, spacing: Spacing.xs) {
                    title(ramp, style)
                    CardChecklist(preview: preview, date: segment.occurrenceDate, tint: Color(ramp.base))
                    if let groupName {
                        Label(groupName, systemImage: "person.2.fill")
                            .labelStyle(.compact)
                            .font(.caption2.weight(.medium))
                            .foregroundStyle(Color(ramp.text))
                    }
                    meta(ramp)
                }
                .padding(Spacing.md)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
                if let toggleDone {
                    DoneCheck(done: mark == .done, ramp: ramp, toggle: toggleDone)
                        .padding(.trailing, Spacing.sm)
                }
            }
            .background(alignment: .top) { nowFill(ramp) }
            .background(style.background)
            .clipShape(.rect(cornerRadius: Radius.lg))
            .overlay(RoundedRectangle(cornerRadius: Radius.lg).strokeBorder(style.border, lineWidth: style.borderWidth))
            .glow(style.glow)
        }
        .frame(minHeight: CardLayout.height(minutes: duration, checklistLines: preview.shown.count, shared: groupName != nil))
        .opacity(style.opacity)
        .animation(.smooth, value: mark)
    }

    private func title(_ ramp: Ramp, _ style: CardStyle) -> some View {
        HStack(spacing: Spacing.sm) {
            if let activity {
                Image(systemName: activity.symbol).font(.subheadline).foregroundStyle(Color(ramp.text))
            }
            Text(segment.title ?? activity?.name ?? String(localized: "Untitled"))
                .textVariant(.headline)
                .strikethrough(style.struck)
                .foregroundStyle(theme.text)
                .lineLimit(1)
                .frame(maxWidth: .infinity, alignment: .leading)
            if let badge = style.badge {
                Image(systemName: badge)
                    .font(.caption)
                    .foregroundStyle(Color(ramp.base))
                    .symbolEffect(.bounce, value: badge)
            }
        }
    }

    private func meta(_ ramp: Ramp) -> some View {
        HStack(spacing: Spacing.sm) {
            Text(formatDuration(duration)).textVariant(.caption).foregroundStyle(theme.textSecondary)
            if segment.isOverridden {
                Text("Edited").textVariant(.caption).foregroundStyle(Color(ramp.text))
            }
            ConflictNote(text: conflictText)
        }
    }

    /// The share of a running event already behind you, washed in from the top
    /// so it runs the same way as time does down the day.
    @ViewBuilder
    private func nowFill(_ ramp: Ramp) -> some View {
        if let nowProgress, mark == nil {
            GeometryReader { proxy in
                Color(ramp.base).opacity(0.14)
                    .frame(height: proxy.size.height * min(1, max(0, nowProgress)))
                    .animation(.smooth(duration: 0.6), value: nowProgress)
            }
            .allowsHitTesting(false)
        }
    }
}
