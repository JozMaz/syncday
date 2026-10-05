import SyncdayCore
import Foundation

/// The same shape as JavaScript's `toISOString()` (`2026-10-01T22:53:00.123Z`),
/// so timestamps from both clients compare correctly as text.
public func timestamp(_ date: Date = .now) -> Timestamp {
    date.formatted(Date.ISO8601FormatStyle(includingFractionalSeconds: true))
}
