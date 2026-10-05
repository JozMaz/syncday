import SyncdayCore
import SyncdayUI
import SwiftUI

/// For whoever set a family or team goal: how each person is getting on today.
struct SharedGoalsCard: View {
    let goals: [SharedGoal]

    var body: some View {
        if !goals.isEmpty {
            VStack(alignment: .leading, spacing: Spacing.md) {
                SectionLabel("Shared goals").padding(.horizontal, -Spacing.xs)
                ForEach(goals) { goal in
                    SharedGoalRow(goal: goal)
                }
            }
            .glassCard()
            .animation(.smooth, value: goals.map(\.id))
            .transition(.opacity.combined(with: .offset(y: 8)).animation(.smooth))
        }
    }
}
