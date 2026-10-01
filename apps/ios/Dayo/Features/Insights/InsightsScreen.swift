import SwiftUI

struct InsightsScreen: View {
    var body: some View {
        NavigationStack {
            ContentUnavailableView("Insights are on their way", systemImage: "chart.bar")
                .navigationTitle("Insights")
        }
    }
}
