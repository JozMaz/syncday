import SyncdayCore

extension Entitlements {
    /// A few personal goals come free; a Pro group lets its editors set shared
    /// goals even on a free account.
    func canAddHabits(_ directory: Directory, personalCount: Int) -> Bool {
        canAddPersonalHabit(plan, personalCount: personalCount) || directory.writable.contains { SyncdayCore.isPro($0.group.ownerPlan) }
    }

    /// A shared goal rides on the group owner's plan, a personal one on the
    /// viewer's, where a goal already set up can always be changed.
    func canSaveHabit(for audience: HabitAudience, _ directory: Directory, isNew: Bool, personalCount: Int) -> Bool {
        guard let groupId = audience.groupId else { return !isNew || canAddPersonalHabit(plan, personalCount: personalCount) }
        return directory.group(groupId).map { SyncdayCore.isPro($0.group.ownerPlan) } ?? false
    }
}
