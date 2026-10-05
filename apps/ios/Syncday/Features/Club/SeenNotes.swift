import SyncdayCore

/// Notes are ordered by creation time, so "everything up to this moment" is
/// enough to remember what has been read and what has already rung.
enum SeenNotes {
    static let seenUntilKey = "notes.seenUntil"
    static let alertedUntilKey = "notes.alertedUntil"
}

extension Directory {
    /// A note the viewer wrote, including one still waiting for the server to sign it.
    func isViewer(_ authorId: Id?) -> Bool {
        authorId == nil || authorId == viewerId
    }
}
