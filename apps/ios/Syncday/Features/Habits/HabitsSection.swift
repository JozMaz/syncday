import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// Today's goals and, for whoever runs a group, everyone else's progress on the
/// shared ones. One live read feeds both, and the stack lives here rather than
/// in the card so a card with nothing to show leaves no gap behind.
struct HabitsSection: View {
    @Environment(Directory.self) private var directory
    @State private var snapshot = HabitSnapshot()
    let today: LocalDate

    var body: some View {
        VStack(spacing: Spacing.lg) {
            HabitsStrip(
                days: habitDays(snapshot.habits, snapshot.logs, viewerId: directory.viewerId, on: today).filter(\.due),
                today: today,
                personalCount: personalHabitCount
            )
            SharedGoalsCard(
                goals: sharedGoals(
                    snapshot.habits, snapshot.logs, members: directory.members, viewerId: directory.viewerId,
                    access: directory.access, on: today
                )
            )
        }
        .live($snapshot, id: today) { [today] db in try HabitSnapshot.fetch(db, on: today) }
        .id("habits")
    }

    private var personalHabitCount: Int {
        snapshot.habits.count { $0.groupId == nil && !$0.isArchived }
    }
}
