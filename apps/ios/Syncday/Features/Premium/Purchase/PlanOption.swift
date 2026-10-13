import SyncdayCore
import SyncdayUI
import SwiftUI

struct PlanOption: View {
    @Environment(\.theme) private var theme
    let offer: PlanOffer
    let isSelected: Bool
    let saving: Int?
    /// What the same year costs month by month, shown struck through.
    let fullPrice: String?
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
                    .font(.system(size: 22, weight: .semibold))
                    .foregroundStyle(isSelected ? theme.accent : theme.textTertiary)
                    .contentTransition(.symbolEffect(.replace))
                VStack(alignment: .leading, spacing: Spacing.xs) {
                    HStack(spacing: Spacing.sm) {
                        Text(offer.title).textVariant(.headline).foregroundStyle(theme.text)
                        if let trial {
                            PlanBadge(text: String(localized: "Free for \(trial.span)", comment: "Badge on a plan with a free trial, e.g. Free for 7 days"))
                        } else if let saving {
                            PlanBadge(text: String(localized: "Save \(saving)%"))
                        }
                    }
                    if let detail {
                        Text(detail).textVariant(.caption).foregroundStyle(theme.textSecondary)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                VStack(alignment: .trailing, spacing: 2) {
                    Text(offer.priceString).textVariant(.headline).foregroundStyle(theme.text)
                    if let fullPrice {
                        Text(fullPrice)
                            .textVariant(.caption)
                            .strikethrough()
                            .foregroundStyle(theme.textTertiary)
                            .accessibilityLabel(Text("Instead of \(fullPrice)"))
                    }
                }
            }
            .padding(Spacing.lg)
            .background(isSelected ? theme.accentSoft : theme.surface, in: .rect(cornerRadius: Radius.lg))
            .overlay {
                RoundedRectangle(cornerRadius: Radius.lg)
                    .strokeBorder(isSelected ? theme.accent : theme.separator, lineWidth: isSelected ? 2 : 1)
            }
            .contentShape(.rect(cornerRadius: Radius.lg))
        }
        .buttonStyle(.pressable)
        .sensoryFeedback(.selection, trigger: isSelected) { _, selected in selected }
        .accessibilityAddTraits(isSelected ? .isSelected : [])
    }
}
