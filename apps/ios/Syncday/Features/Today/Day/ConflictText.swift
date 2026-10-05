import SyncdayCore
import SyncdayData
import Foundation

extension DaySnapshot {
    /// Names the first clash, the group it belongs to, and how many more there are.
    func conflictText(_ conflicts: [DaySegment]?) -> String? {
        guard let conflicts, let first = conflicts.first else { return nil }
        let title = title(of: first) ?? String(localized: "Untitled")
        if conflicts.count > 1 {
            return String(localized: "Overlaps with \(title) and \(conflicts.count - 1) more")
        }
        if let group = first.groupId.flatMap({ groupNames[$0] }) {
            return String(localized: "Overlaps with \(title) · \(group)")
        }
        return String(localized: "Overlaps with \(title)")
    }
}
