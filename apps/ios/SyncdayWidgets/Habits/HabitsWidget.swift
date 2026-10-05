import SwiftUI
import WidgetKit

struct HabitsWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "Habits", provider: HabitsProvider()) { entry in
            HabitsWidgetView(entry: entry)
                .containerBackground(.fill.tertiary, for: .widget)
        }
        .configurationDisplayName("Habits")
        .description("Your water and daily goals at a glance.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}

struct HabitsWidgetView: View {
    @Environment(\.widgetFamily) private var family
    let entry: HabitsEntry

    private var shown: [HabitItem] { Array(entry.habits.prefix(family == .systemSmall ? 2 : 4)) }

    var body: some View {
        if entry.locked || shown.isEmpty {
            VStack(alignment: .leading, spacing: 6) {
                Image(systemName: "drop.fill").font(.system(size: 20)).foregroundStyle(.blue)
                Text(entry.locked ? "Track water and habits with Pro" : "Add a habit in the app")
                    .font(.system(size: 13, weight: .semibold))
                Spacer(minLength: 0)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        } else {
            VStack(alignment: .leading, spacing: family == .systemSmall ? 8 : 10) {
                ForEach(shown, id: \.self) { HabitRow(item: $0, showsAmount: family != .systemSmall) }
                Spacer(minLength: 0)
            }
        }
    }
}

private struct HabitRow: View {
    @Environment(\.widgetTint) private var tint
    let item: HabitItem
    let showsAmount: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 3) {
            HStack(spacing: 5) {
                Image(systemName: item.symbol).font(.system(size: 12, weight: .semibold)).foregroundStyle(tint.base(item.color))
                Text(item.name).font(.system(size: 12, weight: .semibold)).lineLimit(1)
                Spacer(minLength: 4)
                if item.streak >= 2 {
                    Label("\(item.streak)", systemImage: "flame.fill")
                        .labelStyle(.titleAndIcon)
                        .font(.system(size: 11, weight: .semibold))
                        .foregroundStyle(.orange)
                }
            }
            ProgressView(value: item.progress).tint(tint.base(item.color))
            if showsAmount {
                Text(item.amount).font(.system(size: 11)).foregroundStyle(.secondary)
            }
        }
    }
}
