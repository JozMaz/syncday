import DayoCore
import DayoUI
import SwiftUI

struct PlanOption: View {
    @Environment(\.theme) private var theme
    let offer: PlanOffer
    let isSelected: Bool
    let saving: Int?
    /// Set when this person can still take the plan's free trial.
    let trial: TrialLength?
    let select: () -> Void

    private var detail: String? {
        guard let trial else { return offer.detail }
        return String(localized: "Free for \(trial.span), then \(offer.priceAfterTrial)")
    }

    var body: some View {
        Button(action: select) {
            HStack(spacing: Spacing.md) {
                Image(systemName: isSelected ? "checkmark.circle.fill" : "circle")
                    .font(.system(size: 22))
                    .foregroundStyle(isSelected ? theme.accent : theme.textTertiary)
                    .contentTransition(.symbolEffect(.replace))
                VStack(alignment: .leading, spacing: Spacing.xs) {
                    HStack(spacing: Spacing.sm) {
                        Text(offer.title).textVariant(.headline).foregroundStyle(theme.text)
                        if let trial {
                            PlanBadge(text: String(localized: "\(trial.length) free trial"))
                        } else if let saving {
                            PlanBadge(text: String(localized: "Save \(saving)%"))
                        }
                    }
                    if let detail {
                        Text(detail).textVariant(.caption).foregroundStyle(theme.textSecondary)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                Text(offer.priceString).textVariant(.headline).foregroundStyle(theme.text)
            }
            .padding(Spacing.lg)
            .background(isSelected ? theme.accentSoft : theme.surface, in: .rect(cornerRadius: Radius.lg))
            .overlay {
                RoundedRectangle(cornerRadius: Radius.lg)
                    .strokeBorder(isSelected ? theme.accent : theme.separator, lineWidth: isSelected ? 2 : 1)
            }
            .contentShape(.rect(cornerRadius: Radius.lg))
        }
        .buttonStyle(PressScale())
        .sensoryFeedback(.selection, trigger: isSelected) { _, selected in selected }
        .accessibilityAddTraits(isSelected ? .isSelected : [])
    }
}
