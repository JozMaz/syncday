import DayoData
import Foundation
import Observation

/// Every long-lived service, built once at launch and handed down through the
/// SwiftUI environment.
@Observable
final class AppEnvironment {
    static let appGroup = "group.com.josh.Dayo"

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
    let notifications: NotificationScheduler
    let router = Router()
    let directory = Directory()

    init(
        database: AppDatabase, baseURL: URL, tokens: any TokenStore, storage: any KeyValueStore,
        urlSession: URLSession = .shared, syncs: Bool = true
    ) {
        let (signedOut, signal) = AsyncStream.makeStream(of: Void.self)
        let api = APIClient(baseURL: baseURL, session: urlSession, tokens: tokens) { signal.yield() }
        let syncEngine = SyncEngine(database: database, api: api)
        let accounts = AccountStore(storage)
        let accountEndpoints = AccountEndpoints(api: api)
        let pushTokens = PushTokenEndpoints(api: api, storage: storage)
        let auth = AuthService(
            database: database, api: api, syncEngine: syncEngine, accounts: accounts,
            device: DeviceIdentity(storage), pushTokens: pushTokens
        )
        let session = Session(accounts: accounts, endpoints: accountEndpoints, auth: auth)

        self.database = database
        self.storage = storage
        self.api = api
        self.syncEngine = syncEngine
        self.session = session
        self.sync = SyncCoordinator(engine: syncEngine, database: database, isEnabled: syncs)
        self.auth = auth
        self.accountEndpoints = accountEndpoints
        self.groupEndpoints = GroupEndpoints(api: api, database: database)
        let entitlements = Entitlements(session: session, storage: storage)
        self.entitlements = entitlements
        self.pushTokens = pushTokens
        self.notifications = NotificationScheduler(
            database: database, session: session, entitlements: entitlements, storage: storage
        )

        Task { [session] in
            for await _ in signedOut { session.sessionEnded() }
        }
    }

    static func live() -> AppEnvironment {
        #if DEBUG
        if DemoMode.isOn { return demo() }
        #endif
        let container = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: appGroup)
            ?? URL.applicationSupportDirectory
        let database: AppDatabase
        do {
            database = try AppDatabase.onDisk(at: container.appending(path: "Database/dayo.sqlite"))
        } catch {
            fatalError("Could not open the database: \(error)")
        }
        return AppEnvironment(
            database: database, baseURL: apiURL, tokens: KeychainTokenStore(), storage: UserDefaultsStore(suiteName: appGroup)
        )
    }

    /// `DAYO_API_URL` in the scheme's environment points a debug build at a local Worker.
    private static var apiURL: URL {
        #if DEBUG
        if let override = ProcessInfo.processInfo.environment["DAYO_API_URL"], let url = URL(string: override) {
            return url
        }
        #endif
        return APIClient.productionURL
    }
}
