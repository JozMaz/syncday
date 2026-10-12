import SyncdayCore
import SyncdayData
import Foundation
import GRDB

/// The app's own database and preferences, read through the shared App Group.
enum WidgetStore {
    static let database: AppDatabase? = try? AppDatabase.onDisk(at: AppGroup.databaseURL)

    /// A widget cannot check a subscription, so it goes by the plan the app last knew.
    static var plan: Plan {
        PlanCache(AppGroup.storage).read() ?? .free
    }

    /// Nothing of an account shows once it has signed out, even before the
    /// app has finished clearing its rows.
    static var isSignedIn: Bool {
        AccountStore(AppGroup.storage).read() != nil
    }

    /// Nil while nobody is signed in.
    static func read<T: Sendable>(_ fetch: @escaping @Sendable (Database) throws -> T) async -> T? {
        guard isSignedIn else { return nil }
        return try? await database?.reader.read(fetch)
    }
}
