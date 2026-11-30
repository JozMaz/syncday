import Foundation

public let iosPendingLimit = 64

/// Headroom under the OS cap, which the system also draws from.
public let scheduleBudget = 50

public enum NotificationKind: String, CaseIterable, Codable, Hashable, Sendable {
    case event, habit, digest, focus, nudge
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
    /// A newer notification in the same slot replaces the one before it, so
    /// the phone shows only the latest. Nil for one that stands on its own.
    public var slot: String?

    public init(
        id: String, kind: NotificationKind, fireAt: Date, title: String, body: String,
        categoryId: String? = nil, data: [String: String] = [:], slot: String? = nil
    ) {
        self.id = id
        self.kind = kind
        self.fireAt = fireAt
        self.title = title
        self.body = body
        self.categoryId = categoryId
        self.data = data
        self.slot = slot
    }
}

/// Every reminder about the day's plan shares one slot: what is now and what is next.
public let eventSlot = "events"

/// Each habit keeps its own latest nudge.
public func habitSlot(_ habitId: Id) -> String {
    "habit:\(habitId)"
}

/// Whole milliseconds since 1970, as JavaScript's `Date.getTime()` reports them.
func epochMilliseconds(_ date: Date) -> Int64 {
    Int64((date.timeIntervalSince1970 * 1000).rounded())
}
