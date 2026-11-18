import SyncdayData
import SwiftUI

struct MainTabs: View {
    @Environment(SyncCoordinator.self) private var sync
    @Environment(AppEnvironment.self) private var environment
    @Environment(Session.self) private var session
    @State private var people = PeopleSnapshot()
    @Environment(\.scenePhase) private var scenePhase

    var body: some View {
        @Bindable var router = environment.router
        TabView(selection: $router.tab) {
            Tab(value: .today) { TodayScreen() } label: { label(.today) }
            Tab(value: .activities) { ActivitiesScreen() } label: { label(.activities) }
            Tab(value: .insights) { InsightsScreen() } label: { label(.insights) }
            Tab(value: .settings) { SettingsScreen() } label: { label(.settings) }
        }
        .tabBarMinimizeBehavior(.onScrollDown)
        .pendingPaywall()
        .notificationSync()
        .pinnedEventWatch()
        .demoLaunch()
        .task { await sync.run() }
        .live($people, PeopleSnapshot.fetch)
        .onChange(of: people, initial: true) { _, next in
            environment.directory.update(next, viewerId: session.viewerId, viewerPlan: environment.entitlements.plan)
        }
        .onChange(of: session.viewerId) { _, viewer in
            environment.directory.update(people, viewerId: viewer, viewerPlan: environment.entitlements.plan)
        }
        .onChange(of: environment.entitlements.plan) { _, plan in
            environment.directory.update(people, viewerId: session.viewerId, viewerPlan: plan)
        }
        .onChange(of: scenePhase) { _, phase in
            if phase == .active {
                environment.calendar.refresh()
                Task {
                    await sync.syncNow()
                    await environment.healthSteps.update()
                }
            }
        }
    }

    /// The tab bar fills every symbol by default; asking for no variant keeps
    /// the outline on the tabs not chosen.
    private func label(_ tab: AppTab) -> some View {
        Label(tab.title, systemImage: tab.symbol(selected: environment.router.tab == tab))
            .environment(\.symbolVariants, .none)
    }
}
