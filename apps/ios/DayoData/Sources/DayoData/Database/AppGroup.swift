import Foundation

/// The container the app shares with its widgets: the database lives here, and
/// so do the small values the widgets need, such as the last known plan.
public enum AppGroup {
    public static let id = "group.com.josh.Dayo"

    public static var databaseURL: URL {
        let container = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: id)
            ?? URL.applicationSupportDirectory
        return container.appending(path: "Database/dayo.sqlite")
    }

    public static var storage: UserDefaultsStore {
        UserDefaultsStore(suiteName: id)
    }
}
