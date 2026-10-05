#if DEBUG
import SyncdayCore
import SyncdayData

/// Loads the sample data into a real account: the groups are made on the
/// server, as only it may make them, and everything else is written locally
/// and synced up.
struct SampleDataLoader {
    let environment: AppEnvironment

    var sample: SampleData { SampleData(database: environment.database, storage: environment.storage) }

    /// A plan's group limit only skips that group.
    func load() async throws {
        var groups: [SampleGroup: Id] = [:]
        for group in SampleGroup.allCases {
            do {
                groups[group] = try await environment.groupEndpoints.create(name: group.name).id
            } catch where error.isLimit {
                continue
            }
        }
        try await sample.load(groups: groups)
        await environment.sync.syncNow()
    }

    func remove() async throws {
        for groupId in try await sample.unload() {
            try? await environment.groupEndpoints.delete(groupId)
        }
        await environment.sync.syncNow()
    }
}
#endif
