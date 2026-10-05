import SyncdayCore
import SyncdayUI
import SwiftUI

/// The last dozen times this came round, and how the run is going. A one-off
/// has no run, so it has no section.
struct RuleHistorySection: View {
    @Environment(\.theme) private var theme
    let history: OccurrenceHistory?
    let ramp: Ramp

    var body: some View {
        if let history {
            Section("History") {
                if history.entries.isEmpty {
                    Text("Your track record starts after the first one.")
                        .textVariant(.callout)
                        .foregroundStyle(theme.textSecondary)
                } else {
                    VStack(alignment: .leading, spacing: Spacing.md) {
                        WrapLayout(spacing: Spacing.sm, lineSpacing: Spacing.sm) {
                            ForEach(history.entries, id: \.date) { entry in
                                HistoryDot(state: entry.state, ramp: ramp)
                            }
                        }
                        summary(history)
                    }
                    .padding(.vertical, Spacing.xs)
                }
            }
            .themedRows()
        }
    }

    private func summary(_ history: OccurrenceHistory) -> some View {
        HStack(spacing: Spacing.lg) {
            if history.streak > 0 {
                let orange = theme.ramp(.orange)
                Label {
                    Text("\(history.streak) in a row").foregroundStyle(Color(orange.text))
                } icon: {
                    Image(systemName: "flame.fill")
                        .font(.system(size: 14, weight: .semibold))
                        .foregroundStyle(Color(orange.base))
                        .symbolMotion(.bounce, trigger: history.streak)
                }
                .labelStyle(.compact)
            }
            if let rate = history.doneRate {
                Text("\(Int((rate * 100).rounded()))% done").foregroundStyle(theme.textSecondary)
            }
        }
        .textVariant(.callout)
    }
}
