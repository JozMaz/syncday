import SyncdayCore
import SyncdayUI
import SwiftUI

/// Daily goals under the now card. After a subscription lapses the habits
/// stay and still log; only adding more than the free few and their reminders are locked.
struct HabitsStrip: View {
    @Environment(Directory.self) private var directory
    @Environment(Entitlements.self) private var entitlements
    @Environment(Router.self) private var router
    /// Only the goals due today.
    let days: [HabitDay]
    let today: LocalDate
    /// Personal goals already set up, counted against the free plan's few.
    let personalCount: Int

    var body: some View {
        let allowed = entitlements.canAddHabits(directory, personalCount: personalCount)

        ScrollView(.horizontal) {
            HStack(alignment: .top, spacing: Spacing.xs) {
                ForEach(Array(days.enumerated()), id: \.element.id) { index, day in
                    HabitTile(day: day, date: today)
                        .transition(.scale(scale: 0.85).combined(with: .opacity).animation(.smooth.delay(Double(index) * 0.04)))
                }
                if !allowed && days.isEmpty { WaterTeaser(action: add) }
                AddHabitTile(locked: !allowed, action: add)
            }
            .animation(.smooth, value: days.map(\.id))
        }
        .scrollIndicators(.hidden)
        .scrollClipDisabled()
        .contentMargins(.horizontal, Spacing.lg, for: .scrollContent)
        .padding(.horizontal, -Spacing.lg)
    }

    private func add() {
        router.present(entitlements.canAddHabits(directory, personalCount: personalCount) ? .newHabit(groupId: nil) : .paywall(.habits))
    }
}
