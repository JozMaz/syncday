import SyncdayCore
import SyncdayUI
import SwiftUI

struct EventCard<Menu: View>: View {
    @Environment(\.theme) private var theme
    let segment: DaySegment
    let activity: Activity?
    let checklist: [ChecklistItem]
    let conflictText: String?
    let hidesGroup: Bool
    let going: Int
    let mark: MarkOutcome?
    /// How far through the event we are, when it is the one happening now.
    let nowProgress: Double?
    let open: () -> Void
    /// Left out for a day still ahead: nothing there can be done yet.
    let toggleDone: (() -> Void)?
    @ViewBuilder let menu: Menu

    private var duration: Int { segment.endMinute - segment.startMinute }

    var body: some View {
        let ramp = theme.ramp(activity?.color ?? .graphite)
        let style = CardStyle(ramp, priority: segment.priority, mark: mark, isNow: nowProgress != nil)
        let preview = checklistPreview(checklist, durationMin: duration)
        let shape = RoundedRectangle(cornerRadius: Radius.lg)

        HStack(alignment: .top, spacing: Spacing.sm) {
            TimeRail(segment: segment, tint: Color(ramp.base))
            Button(action: open) {
                HStack(spacing: 0) {
                    Rectangle().fill(Color(ramp.base)).frame(width: CardLayout.stripeWidth)
                    details(ramp, style, preview)
                    if let toggleDone {
                        DoneCheck(done: mark == .done, ramp: ramp, toggle: toggleDone).padding(.trailing, Spacing.sm)
                    }
                }
                .background(alignment: .top) { NowFill(progress: mark == nil ? nowProgress : nil, tint: Color(ramp.base)) }
                .background(style.background)
                .clipShape(shape)
                .overlay(shape.strokeBorder(style.border, lineWidth: style.borderWidth))
                .contentShape(.contextMenuPreview, shape)
                .glow(style.glow)
            }
            .buttonStyle(.pressable(feedback: .impact(weight: .light)))
            .contextMenu { menu }
        }
        .frame(minHeight: CardLayout.height(minutes: duration, checklistLines: preview.shown.count, shared: segment.groupId != nil))
        .opacity(style.opacity)
        .animation(.smooth, value: mark)
    }

    private func details(_ ramp: Ramp, _ style: CardStyle, _ preview: ChecklistPreview) -> some View {
        VStack(alignment: .leading, spacing: Spacing.xs) {
            CardTitleRow(title: segment.title, activity: activity, ramp: ramp, style: style)
            CardChecklist(preview: preview, date: segment.occurrenceDate, tint: Color(ramp.base))
            SharedBadge(groupId: segment.groupId, authorId: segment.authorId, hideGroup: hidesGroup)
            AssigneeTag(assigneeId: segment.assigneeId)
            if segment.groupId != nil { RsvpTag(going: going) }
            CardMeta(duration: duration, edited: segment.isOverridden, conflictText: conflictText, ramp: ramp)
        }
        .padding(Spacing.md)
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }
}
