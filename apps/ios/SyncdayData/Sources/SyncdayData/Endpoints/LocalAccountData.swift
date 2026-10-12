/// Everything this device keeps of an account outside the Keychain. Erased
/// whenever a session ends, so whoever picks the phone up next finds none of it.
public struct LocalAccountData: Sendable {
    private let database: AppDatabase
    private let storage: any KeyValueStore

    public init(database: AppDatabase, storage: any KeyValueStore) {
        self.database = database
        self.storage = storage
    }

    /// The stored account goes first: the widgets read it to know whether
    /// anyone is signed in.
    public func erase() async {
        AccountStore(storage).clear()
        AppleUserStore(storage).clear()
        RunningFocusStore(storage).write(nil)
        PlanCache(storage).clear()
        PendingPaywall(storage).clear()
        try? await database.writer.write { try AccountData.wipe($0) }
    }

    /// Rows nobody owns, which a sync round that was already under way can
    /// write after `erase`. A newly signed-in account's rows are left alone.
    public func eraseUnowned() async {
        try? await database.writer.write { db in
            if try AccountData.owner(db) == nil { try AccountData.wipe(db) }
        }
    }
}
