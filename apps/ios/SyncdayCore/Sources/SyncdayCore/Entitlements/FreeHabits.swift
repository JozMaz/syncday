/// Personal goals a free plan covers. Enough for the everyday ones, such as
/// water and steps, so the habit of opening the app forms before any paywall.
public let freeHabitLimit = 3

/// The personal goals a free plan keeps reminding about: the first ones set up.
/// Goals beyond them stay and still log, they just wait for Pro to remind.
public func freePersonalHabitIds(_ habits: [Habit]) -> Set<Id> {
    let personal = habits
        .filter { $0.groupId == nil && !$0.isArchived && $0.deletedAt == nil }
        .sorted { ($0.createdAt, $0.id) < ($1.createdAt, $1.id) }
    return Set(personal.prefix(freeHabitLimit).map(\.id))
}

/// Whether another personal goal can be set up on this plan.
public func canAddPersonalHabit(_ plan: Plan, personalCount: Int) -> Bool {
    isFeatureAllowed(plan, .habits) || personalCount < freeHabitLimit
}
