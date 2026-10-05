import SyncdayCore
import SyncdayUI
import SwiftUI

struct SuggestionCard: View {
    @Environment(\.theme) private var theme
    let suggestion: GapSuggestion
    let activity: Activity
    let pick: () -> Void

    var body: some View {
        let ramp = theme.ramp(activity.color)

        Button(action: pick) {
            HStack(spacing: Spacing.md) {
                Image(systemName: activity.symbol)
                    .font(.system(size: 18, weight: .semibold))
                    .foregroundStyle(Color(ramp.onBase))
                    .symbolMotion(.bounce)
                    .frame(width: 40, height: 40)
                    .background(Color(ramp.base), in: .circle)
                VStack(alignment: .leading, spacing: Spacing.xs) {
                    Text(activity.name).textVariant(.headline).foregroundStyle(theme.text)
                    Text(detail).textVariant(.caption).foregroundStyle(theme.textSecondary)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                Image(systemName: "plus.circle.fill").font(.system(size: 22, weight: .semibold)).foregroundStyle(Color(ramp.base))
            }
            .padding(Spacing.lg)
            .background(Color(ramp.soft), in: .rect(cornerRadius: Radius.lg))
            .overlay(RoundedRectangle(cornerRadius: Radius.lg).strokeBorder(Color(ramp.border)))
            .contentShape(.rect)
        }
        .buttonStyle(.pressable)
    }

    private var detail: String {
        let range = formatRange(suggestion.startMinute, suggestion.startMinute + suggestion.durationMin)
        guard suggestion.timesAround > 0 else { return range }
        return "\(range) · \(String(localized: "you often do this now"))"
    }
}
