import SyncdayCore

extension Entitlements {
    /// A Pro group lets its editors set shared goals even on a free account.
    func canAddHabits(_ directory: Directory) -> Bool {
        can(.habits) || directory.writable.contains { $0.group.ownerPlan == .pro }
    }

    /// A shared goal rides on the group owner's plan, a personal one on the viewer's.
    func canSaveHabit(for audience: HabitAudience, _ directory: Directory) -> Bool {
        guard let groupId = audience.groupId else { return can(.habits) }
        return directory.group(groupId)?.group.ownerPlan == .pro
    }
}
