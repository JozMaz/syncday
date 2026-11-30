import SyncdayData
import Foundation
import Observation

/// Every long-lived service, built once at launch and handed down through the
/// SwiftUI environment.
@Observable
final class AppEnvironment {
    static let appGroup = AppGroup.id

    let database: AppDatabase
    let storage: any KeyValueStore
    let api: APIClient
    let syncEngine: SyncEngine
    let session: Session
    let sync: SyncCoordinator
    let auth: AuthService
    let accountEndpoints: AccountEndpoints
    let groupEndpoints: GroupEndpoints
    let entitlements: Entitlements
    let pushTokens: PushTokenEndpoints
    let feedback: FeedbackEndpoints
    let notifications: NotificationScheduler
    let healthSteps: HealthSteps
    let calendar: CalendarFeed
    let router = Router()
    let directory = Directory()

    init(
        database: AppDatabase, baseURL: URL, tokens: any TokenStore, storage: any KeyValueStore,
        urlSession: URLSession = APIClient.uncachedSession(), syncs: Bool = true
    ) {
        let (signedOut, signal) = AsyncStream.makeStream(of: Void.self)
        let api = APIClient(baseURL: baseURL, session: urlSession, tokens: tokens) { signal.yield() }
        let syncEngine = SyncEngine(database: database, api: api)
        let accountEndpoints = AccountEndpoints(api: api)
        let pushTokens = PushTokenEndpoints(api: api, storage: storage)
        let auth = AuthService(database: database, api: api, syncEngine: syncEngine, storage: storage, pushTokens: pushTokens)
        let session = Session(accounts: AccountStore(storage), endpoints: accountEndpoints, auth: auth)

        self.database = database
        self.storage = storage
        self.api = api
        self.syncEngine = syncEngine
        self.session = session
        let sync = SyncCoordinator(engine: syncEngine, database: database, isEnabled: syncs)
        self.sync = sync
        self.auth = auth
        self.accountEndpoints = accountEndpoints
        self.groupEndpoints = GroupEndpoints(api: api, database: database)
        let entitlements = Entitlements(session: session, storage: storage, sync: sync)
        self.entitlements = entitlements
        self.pushTokens = pushTokens
        self.feedback = FeedbackEndpoints(api: api)
        let notifications = NotificationScheduler(
            database: database, session: session, entitlements: entitlements, storage: storage,
            pushTokens: pushTokens, reminders: ReminderEndpoints(api: api), config: ConfigEndpoints(api: api)
        )
        self.notifications = notifications
        self.healthSteps = HealthSteps(database: database, storage: storage, session: session, sync: sync)
        self.calendar = CalendarFeed(storage: storage)

        Task { [session] in
            for await _ in signedOut { await session.sessionEnded() }
        }
        Task { [session] in
            await session.reconcile()
            await DeviceSession.follow(session, notifications)
        }
        Task { [session] in
            await AppleCredentialWatch(session: session, storage: storage).run()
        }
    }

    static func live() -> AppEnvironment {
        #if DEBUG
        if DemoMode.isOn { return demo() }
        #endif
        let database: AppDatabase
        do {
            database = try AppDatabase.onDisk(at: AppGroup.databaseURL)
        } catch {
            fatalError("Could not open the database: \(error)")
        }
        return AppEnvironment(
            database: database, baseURL: apiURL, tokens: KeychainTokenStore(), storage: AppGroup.storage
        )
    }

    /// `SYNCDAY_API_URL` in the scheme's environment points a debug build at a local Worker.
    private static var apiURL: URL {
        #if DEBUG
        if let override = ProcessInfo.processInfo.environment["SYNCDAY_API_URL"], let url = URL(string: override) {
            return url
        }
        #endif
        return APIClient.productionURL
    }
}
