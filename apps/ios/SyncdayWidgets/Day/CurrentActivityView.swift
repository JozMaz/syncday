import SwiftUI
import WidgetKit

struct CurrentActivityView: View {
    @Environment(\.widgetFamily) private var family
    let entry: DayEntry

    var body: some View {
        switch family {
        case .accessoryInline: InlineDayView(entry: entry)
        case .accessoryRectangular: RectangularDayView(entry: entry)
        default: HomeDayView(entry: entry, family: family)
        }
    }
}

/// The home screen sizes: what is on now, then next, then the rest of the day.
private struct HomeDayView: View {
    let entry: DayEntry
    let family: WidgetFamily

    var body: some View {
        if entry.current == nil && entry.next == nil {
            Text("Nothing scheduled").font(.caption.weight(.semibold)).foregroundStyle(.secondary)
                .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
        } else {
            VStack(alignment: .leading, spacing: family == .systemSmall ? 6 : 10) {
                if let current = entry.current {
                    NowBlock(item: current, compact: family == .systemSmall)
                }
                if let next = entry.next, family != .systemSmall || entry.current == nil {
                    VStack(alignment: .leading, spacing: 4) {
                        Caption("NEXT")
                        DayRow(item: next)
                    }
                }
                if family == .systemLarge {
                    ForEach(entry.rest, id: \.self) { DayRow(item: $0) }
                }
                Spacer(minLength: 0)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
    }
}

private struct NowBlock: View {
    @Environment(\.widgetTint) private var tint
    let item: DayItem
    let compact: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 3) {
            HStack(spacing: 5) {
                Image(systemName: item.symbol).font(.system(size: 13, weight: .semibold)).foregroundStyle(tint.base(item.color))
                Caption("NOW")
            }
            Text(item.title).font(.system(size: compact ? 17 : 20, weight: .bold)).lineLimit(1)
            Text("\(Text(item.endsAt, style: .relative)) left").font(.caption).foregroundStyle(.secondary)
            ProgressView(timerInterval: item.startsAt...item.endsAt, countsDown: false) { EmptyView() } currentValueLabel: { EmptyView() }
                .tint(tint.base(item.color))
        }
    }
}

struct DayRow: View {
    @Environment(\.widgetTint) private var tint
    let item: DayItem

    var body: some View {
        HStack(spacing: 6) {
            Image(systemName: item.symbol).font(.system(size: 11, weight: .semibold)).foregroundStyle(tint.base(item.color))
            Text(item.title).font(.system(size: 12, weight: .medium)).lineLimit(1)
            Spacer(minLength: 4)
            Text(item.range).font(.system(size: 11)).monospacedDigit().foregroundStyle(.secondary)
        }
    }
}

struct Caption: View {
    let text: Text

    init(_ text: LocalizedStringKey) {
        self.text = Text(text)
    }

    /// Text the app already put in the person's language, such as a timer's label.
    init(verbatim text: String) {
        self.text = Text(verbatim: text)
    }

    var body: some View {
        text.font(.system(size: 11, weight: .semibold)).foregroundStyle(.secondary)
    }
}
