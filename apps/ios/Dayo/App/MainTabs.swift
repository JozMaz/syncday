import DayoData
import SwiftUI

struct MainTabs: View {
    @Environment(SyncCoordinator.self) private var sync
    @Environment(AppEnvironment.self) private var environment
    @Environment(Session.self) private var session
    @State private var people = PeopleSnapshot()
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
        .pendingPaywall()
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
