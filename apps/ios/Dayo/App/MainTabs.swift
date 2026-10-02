import DayoData
import SwiftUI

enum MainTab: String, Hashable {
    case today, activities, insights, settings
}

struct MainTabs: View {
    @Environment(SyncCoordinator.self) private var sync
    @Environment(AppEnvironment.self) private var environment
    @Environment(Session.self) private var session
    @State private var people = PeopleSnapshot()
    @State private var tab = MainTab.launch
    @Environment(\.scenePhase) private var scenePhase

    var body: some View {
        TabView(selection: $tab) {
            Tab("Today", systemImage: "calendar.day.timeline.left", value: .today) {
                TodayScreen()
            }
            Tab("Activities", systemImage: "square.grid.2x2", value: .activities) {
                ActivitiesScreen()
            }
            Tab("Insights", systemImage: "chart.bar", value: .insights) {
                InsightsScreen()
            }
            Tab("Settings", systemImage: "gearshape", value: .settings) {
                SettingsScreen()
            }
        }
        .tabBarMinimizeBehavior(.onScrollDown)
        .pendingPaywall()
        .demoLaunch()
        .task { await sync.run() }
        .live($people, PeopleSnapshot.fetch)
        .onChange(of: people, initial: true) { _, next in
            environment.directory.update(next, viewerId: session.viewerId)
        }
        .onChange(of: session.viewerId) { _, viewer in
            environment.directory.update(people, viewerId: viewer)
        }
        .onChange(of: scenePhase) { _, phase in
            if phase == .active { Task { await sync.syncNow() } }
        }
    }
}
