import SwiftUI

struct MainTabs: View {
    @Environment(SyncCoordinator.self) private var sync
    @Environment(\.scenePhase) private var scenePhase

    var body: some View {
        TabView {
            Tab("Today", systemImage: "calendar.day.timeline.left") {
                TodayScreen()
            }
            Tab("Activities", systemImage: "square.grid.2x2") {
                ActivitiesScreen()
            }
            Tab("Insights", systemImage: "chart.bar") {
                InsightsScreen()
            }
            Tab("Settings", systemImage: "gearshape") {
                SettingsScreen()
            }
        }
        .tabBarMinimizeBehavior(.onScrollDown)
        .task { await sync.run() }
        .onChange(of: scenePhase) { _, phase in
            if phase == .active { Task { await sync.syncNow() } }
        }
    }
}
