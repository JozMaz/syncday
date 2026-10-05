import SyncdayCore
import SyncdayData

/// What the viewer's plan lets them run. Only owners create and invite, so the
/// owner's plan is the viewer's own here; the server checks again against the
/// account, which is what really counts.
struct GroupQuota {
    let plan: Plan
    let ownedCount: Int

    init(_ entitlements: Entitlements, _ directory: Directory) {
        plan = entitlements.plan
        ownedCount = directory.groups.count { $0.access.role == .owner }
    }

    var canCreate: Bool { canCreateGroup(plan, ownedCount: ownedCount) }
    var maxMembers: Int { groupLimits(plan).maxMembers }

    func seats(members: Int, pending: Int) -> SeatCount {
        SeatCount(used: members + pending, max: maxMembers, full: !canInvite(plan, Seats(members: members, pending: pending)))
    }
}

struct SeatCount {
    let used: Int
    let max: Int
    let full: Bool
}

extension Error {
    /// A 402 for a group or member limit: the answer is the paywall, not an alert.
    var isLimit: Bool { (self as? APIError)?.limitCode != nil }
}
