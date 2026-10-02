import DayoCore
import DayoUI
import SwiftUI

struct BenefitRow: View {
    @Environment(\.theme) private var theme
    let feature: PremiumFeature

    var body: some View {
        let copy = BenefitCopy(feature)
        let ramp = theme.ramp(copy.color)
        HStack(spacing: Spacing.md) {
            Image(systemName: copy.symbol)
                .font(.system(size: 20, weight: .semibold))
                .foregroundStyle(Color(ramp.text))
                .symbolEffect(.bounce, options: .nonRepeating)
                .frame(width: 44, height: 44)
                .background(Color(ramp.soft), in: .rect(cornerRadius: Radius.md))
                .overlay(RoundedRectangle(cornerRadius: Radius.md).strokeBorder(Color(ramp.border)))
            VStack(alignment: .leading, spacing: Spacing.xs) {
                Text(copy.title).textVariant(.headline).foregroundStyle(theme.text)
                Text(copy.body).textVariant(.callout).foregroundStyle(theme.textSecondary)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .accessibilityElement(children: .combine)
    }
}
