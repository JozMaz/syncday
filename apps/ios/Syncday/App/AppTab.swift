import SwiftUI

/// The four tabs, with the outline symbol shown at rest and the filled one
/// once chosen, as the old app's tab bar drew them.
enum AppTab: String, Hashable, CaseIterable {
    case today, activities, insights, settings

    var title: LocalizedStringKey {
        switch self {
        case .today: "Today"
        case .activities: "Activities"
        case .insights: "Insights"
        case .settings: "Settings"
        }
    }

    func symbol(selected: Bool) -> String {
        switch self {
        case .today: "calendar.day.timeline.left"
        case .activities: selected ? "square.grid.2x2.fill" : "square.grid.2x2"
        case .insights: selected ? "chart.bar.fill" : "chart.bar"
        case .settings: selected ? "gearshape.fill" : "gearshape"
        }
    }
}
