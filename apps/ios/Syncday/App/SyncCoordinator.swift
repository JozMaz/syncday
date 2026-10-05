import SyncdayData
import Foundation
import Observation

/// Decides when to sync: shortly after launch, after local edits settle, when
/// the app comes back to the foreground, and again after a spell offline.
@Observable
final class SyncCoordinator {
    private(set) var outcome: SyncOutcome?
    private(set) var isRunning = false

    private let engine: SyncEngine
    private let database: AppDatabase
    private let isEnabled: Bool
    private var retry: Task<Void, Never>?

    static let settleDelay: Duration = .milliseconds(1500)
    static let offlineRetryDelay: Duration = .seconds(30)

    /// A disabled coordinator never syncs, for demo data that must stay on the device.
    init(engine: SyncEngine, database: AppDatabase, isEnabled: Bool = true) {
        self.engine = engine
        self.database = database
        self.isEnabled = isEnabled
    }

    /// Runs for as long as the signed-in UI is on screen.
    func run() async {
        guard isEnabled else { return }
        try? await Task.sleep(for: Self.settleDelay)
        await syncNow()
        await watchLocalEdits()
    }

    func syncNow() async {
        guard isEnabled else { return }
        retry?.cancel()
        isRunning = true
        let result = await engine.syncNow()
        isRunning = false
        if result != .skipped { outcome = result }
        if result == .offline { scheduleRetry() }
    }

    private func watchLocalEdits() async {
        var pending: Task<Void, Never>?
        for await _ in database.syncedTableChanges() {
            pending?.cancel()
            pending = Task {
                try? await Task.sleep(for: Self.settleDelay)
                guard !Task.isCancelled, (try? await database.hasPendingChanges()) == true else { return }
                await syncNow()
            }
        }
    }

    private func scheduleRetry() {
        retry = Task {
            try? await Task.sleep(for: Self.offlineRetryDelay)
            guard !Task.isCancelled else { return }
            await syncNow()
        }
    }
}
