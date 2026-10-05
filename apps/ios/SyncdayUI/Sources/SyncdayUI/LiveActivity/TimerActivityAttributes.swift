#if os(iOS)
import ActivityKit
import SyncdayCore

/// One Live Activity layout for a focus session and for the event happening
/// now. The clock and bar run from `startsAt`/`endsAt`, so they keep moving
/// with the app suspended.
public struct TimerActivityAttributes: ActivityAttributes {
    public typealias ContentState = FocusTimer

    public enum Kind: String, Codable, Hashable, Sendable {
        case event, focus
    }

    public var kind: Kind

    public init(kind: Kind) {
        self.kind = kind
    }
}
#endif
