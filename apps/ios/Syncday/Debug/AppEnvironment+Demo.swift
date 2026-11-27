#if DEBUG
import SyncdayData
import Foundation

extension AppEnvironment {
    /// A throwaway in-memory world: the demo account is already signed in, the
    /// sample data is written before the first screen draws, sync is off, and
    /// the few server calls the screens make are answered on the device.
    static func demo() -> AppEnvironment {
        let viewer = DemoMode.viewer
        let storage = MemoryKeyValueStore()
        if DemoRoute.current != .auth { AccountStore(storage).write(viewer) }
        let database: AppDatabase
        do {
            database = try AppDatabase.inMemory()
            try SampleData(database: database, storage: storage).loadDemo(
                viewer: viewer, themeMode: DemoMode.themeMode, themeId: DemoMode.themeId, accent: DemoMode.accent
            )
            try DemoEmpty.clear(database)
        } catch {
            fatalError("Could not set up demo mode: \(error)")
        }
        return AppEnvironment(
            database: database, baseURL: DemoServer.baseURL, tokens: MemoryTokenStore(Tokens(accessToken: "demo", refreshToken: "demo")),
            storage: storage, urlSession: DemoServer.session(DemoResponder(database: database, viewer: viewer)), syncs: false
        )
    }
}
#endif
