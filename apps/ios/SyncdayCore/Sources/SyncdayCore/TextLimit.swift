/// The longest text the server keeps in each kind of field, counted the way it
/// counts: in UTF-16 units, as JavaScript does. A synced row over a limit is
/// refused, and a refused row is dropped on the device, so fields stop here.
public enum TextLimit {
    /// Activity, habit and profile names.
    public static let name = 80
    public static let groupName = 60
    public static let title = 200
    /// Notes on an event, for the series or for one day, formatting included.
    public static let notes = 20000
    /// A group announcement.
    public static let noteText = 2000
    public static let checklistText = 500
    /// A message sent from Settings to help improve the app.
    public static let feedback = 4000
}

extension String {
    /// The longest start of the string within `limit` UTF-16 units, never
    /// splitting a character such as an emoji.
    public func clipped(toUTF16 limit: Int) -> String {
        guard utf16.count > limit else { return self }
        var used = 0
        var end = startIndex
        for character in self {
            used += character.utf16.count
            guard used <= limit else { break }
            end = index(after: end)
        }
        return String(self[..<end])
    }
}
