import SwiftUI
import WidgetKit

struct CurrentActivityWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "CurrentActivity", provider: DayProvider()) { entry in
            CurrentActivityView(entry: entry)
                .containerBackground(.fill.tertiary, for: .widget)
        }
        .configurationDisplayName("Current activity")
        .description("Shows what you are doing now and what comes next.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryRectangular, .accessoryInline])
    }
}
