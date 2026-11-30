import SyncdayCore
import SyncdayData
import SwiftUI
import WidgetKit

extension View {
    /// Re-plans the device's notifications, and redraws the widgets, whenever
    /// what they depend on moves: a local or synced change, the plan, the
    /// running focus session, or the app coming back to the foreground.
    /// Unchanged plans cost one fingerprint.
    func notificationSync() -> some View {
        modifier(NotificationSync())
    }
}

private struct NotificationSync: ViewModifier {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Entitlements.self) private var entitlements
    @Environment(\.scenePhase) private var scenePhase

    func body(content: Content) -> some View {
        content
            .task { await watchChanges() }
            .task(id: environment.session.viewerId) { await environment.notifications.updateConfig() }
            .task(id: entitlements.plan) { await refresh() }
            .onChange(of: scenePhase) { _, phase in
                switch phase {
                case .active:
                    Task {
                        await refresh()
                        await environment.notifications.updateConfig()
                    }
                case .background: AppDelegate.scheduleRefresh()
                default: break
                }
            }
    }

    private func refresh() async {
        WidgetCenter.shared.reloadAllTimelines()
        await environment.notifications.refresh()
        await PushRegistration.registerIfAllowed()
    }

    private func watchChanges() async {
        var pending: Task<Void, Never>?
        for await _ in environment.database.syncedTableChanges() {
            pending?.cancel()
            pending = Task {
                try? await Task.sleep(for: .seconds(1))
                guard !Task.isCancelled else { return }
                await refresh()
            }
        }
    }
}

/// Re-plans the focus step notifications whenever the session changes.
struct SchedulerFocusReminders: FocusReminders {
    let scheduler: NotificationScheduler

    func reschedule(for focus: RunningFocus?) async {
        await scheduler.refresh()
    }
}
