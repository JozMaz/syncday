import GRDB
import HealthKit
import Observation
import SyncdayCore
import SyncdayData

/// Fills step goals from Apple Health on this iPhone: read only, today and
/// yesterday, since steps walked late at night land after midnight. Updates
/// when the app opens and, through background delivery, about hourly when
/// Health has new steps, so a shared steps goal moves without opening the app.
@MainActor @Observable
final class HealthSteps {
    private static let preferenceKey = "health.steps"
    @ObservationIgnored private let store = HKHealthStore()
    @ObservationIgnored private let steps = HKQuantityType(.stepCount)
    @ObservationIgnored private let database: AppDatabase
    @ObservationIgnored private let storage: any KeyValueStore
    @ObservationIgnored private let session: Session
    @ObservationIgnored private let sync: SyncCoordinator
    @ObservationIgnored private var observing = false
    /// Whether step goals are filled from Apple Health; one switch for all of them.
    private(set) var isOn: Bool

    init(database: AppDatabase, storage: any KeyValueStore, session: Session, sync: SyncCoordinator) {
        self.database = database
        self.storage = storage
        self.session = session
        self.sync = sync
        isOn = storage.string(forKey: Self.preferenceKey) == "1"
    }

    static var isAvailable: Bool { HKHealthStore.isHealthDataAvailable() }

    /// Asks Health for steps, the first time with the system's own sheet.
    /// Health never says whether reading was refused; refused, steps stay at 0.
    func turnOn() async -> Bool {
        guard Self.isAvailable else { return false }
        do {
            try await store.requestAuthorization(toShare: [], read: [steps])
        } catch {
            return false
        }
        storage.set("1", forKey: Self.preferenceKey)
        isOn = true
        observe()
        await update()
        return true
    }

    func turnOff() {
        storage.set(nil as String?, forKey: Self.preferenceKey)
        isOn = false
        store.disableBackgroundDelivery(for: steps) { @Sendable _, _ in }
    }

    /// Set up at launch too, so Health can wake the app when steps change.
    func observe() {
        guard isOn, Self.isAvailable, !observing else { return }
        observing = true
        // Sendable, so not the main actor's: HealthKit calls it on a queue of its
        // own, and a main-actor closure run there stops the app, as the
        // background refresh once did.
        let query = HKObserverQuery(sampleType: steps, predicate: nil) { @Sendable [weak self] _, completion, _ in
            // HealthKit's completion is not marked Sendable; it is called once,
            // after the update, which tells Health the delivery was handled.
            nonisolated(unsafe) let done = completion
            Task { @MainActor in
                await self?.update()
                done()
            }
        }
        store.execute(query)
        store.enableBackgroundDelivery(for: steps, frequency: .hourly) { @Sendable _, _ in }
    }

    func update() async {
        guard isOn, let viewerId = session.viewerId else { return }
        let habits = ((try? await database.reader.read { db in
            try HabitRepository.active().filter(Column("isArchived") == false).fetchAll(db)
        }) ?? []).filter { countsHealthSteps($0) && isMyHabit($0, viewerId) }
        guard !habits.isEmpty else { return }

        let logs = HabitLogRepository(database)
        let today = SyncdayCore.today(in: .current)
        for (date, minute) in [(today.adding(days: -1), 23 * 60 + 59), (today, minuteOfDay(in: .current))] {
            guard let count = await count(on: date) else { continue }
            for habit in habits {
                try? await logs.recordHealthSteps(habit, on: date, steps: count, viewerId: viewerId, minute: minute)
            }
        }
        await sync.syncNow()
    }

    private func count(on date: LocalDate) async -> Int? {
        let start = toInstant(date, 0, in: .current)
        let end = toInstant(date.adding(days: 1), 0, in: .current)
        let descriptor = HKStatisticsQueryDescriptor(
            predicate: .quantitySample(type: steps, predicate: HKQuery.predicateForSamples(withStart: start, end: end)),
            options: .cumulativeSum
        )
        guard let statistics = try? await descriptor.result(for: store) else { return nil }
        return Int(statistics.sumQuantity()?.doubleValue(for: .count()) ?? 0)
    }
}
