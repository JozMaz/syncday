import SyncdayCore
import SyncdayUI
import SwiftUI

/// A slice of the day, drawn like the calendar: time runs down, the event fixed
/// on the left and whatever clashes with it side by side at the same height,
/// scrolling sideways when there are more than two columns of them.
struct OverlapDayView: View {
    let overlaps: EventOverlaps
    let open: (EventRoute) -> Void

    private static let labelWidth: CGFloat = 44
    private static let gap: CGFloat = 4
    private static let targetHeight = 300.0
    private static let minBlock: CGFloat = 22
    /// The event's own column; its name is already the screen's title.
    private static let focusShare: CGFloat = 0.3
    /// Two clash columns in full and a sliver of the next, which says there is more to scroll to.
    private static let visibleColumns: CGFloat = 2.2

    var body: some View {
        let layout = dayViewLayout(overlaps.focus.segment, overlaps.entries.map(\.segment))
        let span = layout.axis.endMinute - layout.axis.startMinute
        let scale = CGFloat(min(1.4, max(0.45, Self.targetHeight / Double(span))))
        let height = CGFloat(span) * scale
        let y = { (minute: Minutes) in CGFloat(minute - layout.axis.startMinute) * scale }

        GeometryReader { proxy in
            let track = max(0, proxy.size.width - Self.labelWidth)
            let focusWidth = track * Self.focusShare
            let area = track - focusWidth - Self.gap
            let clashColumns = layout.columns - 1
            let scrolls = clashColumns > 2
            let column = scrolls
                ? (area - Self.gap * 2) / Self.visibleColumns
                : (area - Self.gap * CGFloat(clashColumns - 1)) / CGFloat(clashColumns)

            ZStack(alignment: .topLeading) {
                HourGrid(hours: layout.hours, y: y, labelWidth: Self.labelWidth)

                block(overlaps.focus, clashes: overlaps.entries.map(\.window), scale: scale)
                    .frame(width: focusWidth, height: blockHeight(overlaps.focus.segment, scale))
                    .offset(x: Self.labelWidth, y: y(overlaps.focus.segment.startMinute))

                ScrollView(.horizontal) {
                    HStack(alignment: .top, spacing: Self.gap) {
                        ForEach(1..<layout.columns, id: \.self) { index in
                            clashColumn(layout.placed.filter { $0.column == index }, y: y, scale: scale)
                                .frame(width: max(0, column), height: height, alignment: .topLeading)
                        }
                    }
                    .scrollTargetLayout()
                }
                .scrollTargetBehavior(.viewAligned)
                .scrollDisabled(!scrolls)
                .scrollIndicators(.hidden)
                .frame(width: max(0, area), height: height)
                .offset(x: Self.labelWidth + focusWidth + Self.gap)
            }
        }
        .frame(height: height + 8)
    }

    private func clashColumn(_ placed: [DayViewLayout.Placed], y: @escaping (Minutes) -> CGFloat, scale: CGFloat) -> some View {
        ZStack(alignment: .topLeading) {
            ForEach(placed, id: \.segment.key) { item in
                if let entry = overlaps.entries.first(where: { $0.id == item.segment.key }) {
                    Button {
                        open(.detail(ruleId: entry.segment.ruleId, date: entry.segment.occurrenceDate))
                    } label: {
                        block(entry.item, clashes: nil, scale: scale)
                    }
                    .buttonStyle(.pressable)
                    .frame(height: blockHeight(entry.segment, scale))
                    .offset(y: y(entry.segment.startMinute))
                }
            }
        }
    }

    private func block(_ item: OverlapItem, clashes: [OverlapWindow]?, scale: CGFloat) -> some View {
        OverlapBlock(item: item, scale: scale, clashes: clashes, height: blockHeight(item.segment, scale))
    }

    private func blockHeight(_ segment: DaySegment, _ scale: CGFloat) -> CGFloat {
        max(Self.minBlock, CGFloat(segment.endMinute - segment.startMinute) * scale)
    }
}
