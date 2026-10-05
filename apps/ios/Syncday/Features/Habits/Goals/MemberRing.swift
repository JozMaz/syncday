import SyncdayCore
import SyncdayUI
import SwiftUI

/// One person's day on a shared goal: their face inside a ring of their progress.
struct MemberRing: View {
    @Environment(Directory.self) private var directory
    @Environment(\.theme) private var theme
    let habit: Habit
    let person: MemberProgress

    var body: some View {
        let ramp = theme.ramp(habit.color)
        VStack(spacing: Spacing.xs) {
            Ring(progress: person.progress, thickness: 4, tint: Color(ramp.base), track: Color(ramp.soft)) {
                PersonAvatar(userId: person.userId, size: 38)
            }
            .frame(width: 52, height: 52)
            Text(shortName)
                .font(.system(size: 11, weight: .medium))
                .foregroundStyle(theme.text)
            Text(formatAmount(person.total, habit.unit))
                .font(.system(size: 10, weight: .medium))
                .monospacedDigit()
                .foregroundStyle(theme.textSecondary)
                .contentTransition(.numericText(value: Double(person.total)))
        }
        .lineLimit(1)
        .frame(width: 64)
        .animation(.smooth, value: person)
        .accessibilityElement(children: .combine)
    }

    /// A full name would not fit under a ring; the face above already says who.
    private var shortName: String {
        let first = directory.profiles[person.userId]?.firstName ?? ""
        return first.isEmpty ? directory.name(of: person.userId) : first
    }
}
