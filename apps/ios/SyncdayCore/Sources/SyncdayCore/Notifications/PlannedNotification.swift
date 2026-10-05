import Foundation

public let iosPendingLimit = 64

/// Headroom under the OS cap, which the system also draws from.
public let scheduleBudget = 50

public enum NotificationKind: String, CaseIterable, Codable, Hashable, Sendable {
    case event, habit, digest, focus
}

public struct PlannedNotification: Identifiable, Hashable, Sendable {
    public var id: String
    public var kind: NotificationKind
    public var fireAt: Date
    public var title: String
    public var body: String
    /// Picks the action buttons iOS shows under the notification.
    public var categoryId: String?
    /// Handed back when the notification is tapped or one of its actions is chosen.
    public var data: [String: String]

    public init(
        id: String, kind: NotificationKind, fireAt: Date, title: String, body: String,
        categoryId: String? = nil, data: [String: String] = [:]
    ) {
        self.id = id
        self.kind = kind
        self.fireAt = fireAt
        self.title = title
        self.body = body
        self.categoryId = categoryId
        self.data = data
    }
}

/// Whole milliseconds since 1970, as JavaScript's `Date.getTime()` reports them.
func epochMilliseconds(_ date: Date) -> Int64 {
    Int64((date.timeIntervalSince1970 * 1000).rounded())
}
