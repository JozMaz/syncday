import SyncdayCore
import SyncdayUI
import SwiftUI

struct InsightsScreen: View {
    @Environment(\.theme) private var theme
    @State private var period = InsightsPeriod.launch

    var body: some View {
        NavigationStack {
            TimelineView(.everyMinute) { context in
                InsightsList(period: $period, today: today(in: .current, now: context.date))
            }
            .background(theme.bg)
            .navigationTitle("Insights")
        }
    }
}
