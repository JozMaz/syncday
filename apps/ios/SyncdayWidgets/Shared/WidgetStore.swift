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

    static func read<T: Sendable>(_ fetch: @escaping @Sendable (Database) throws -> T) async -> T? {
        try? await database?.reader.read(fetch)
    }
}
