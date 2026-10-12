import Foundation

/// Where the database files live. The server holds the account's copy, so the
/// folder stays out of backups. Its files open once the phone has been unlocked
/// after a restart, not only while it is unlocked, so widgets and background
/// sync can still read them on a locked phone; new files inherit the folder's
/// class. Hardening never stops the database opening.
enum DatabaseFolder {
    static func prepare(_ folder: URL) throws {
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        var values = URLResourceValues()
        values.isExcludedFromBackup = true
        var folder = folder
        try? folder.setResourceValues(values)
        protect(folder)
    }

    /// The SQLite file and its WAL and shared-memory companions, which may
    /// predate the folder's protection.
    static func protectContents(of folder: URL) {
        let files = (try? FileManager.default.contentsOfDirectory(at: folder, includingPropertiesForKeys: nil)) ?? []
        files.forEach(protect)
    }

    private static func protect(_ url: URL) {
        #if os(iOS)
        try? FileManager.default.setAttributes(
            [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication], ofItemAtPath: url.path
        )
        #endif
    }
}
