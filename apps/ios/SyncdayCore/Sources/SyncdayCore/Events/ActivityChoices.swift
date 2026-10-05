/// What pickers offer for a personal event: the person's own library, minus
/// what they archived, in their own order.
public func personalActivityChoices(_ activities: [Activity]) -> [Activity] {
    activities.filter { !$0.isArchived && !$0.isDeleted && $0.groupId == nil }
}

/// What the picker offers for a target. A group event sees the group's own
/// activities plus the personal ones that have no counterpart there yet.
public func activityChoices(_ activities: [Activity], groupId: Id?) -> [Activity] {
    let personal = personalActivityChoices(activities)
    guard let groupId else { return personal }
    let inGroup = activities.filter { $0.groupId == groupId && !$0.isArchived && !$0.isDeleted }
    return mergeActivityChoices(inGroup, personal)
}
