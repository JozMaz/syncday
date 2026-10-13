import SyncdayCore
import SyncdayUI
import SwiftUI

/// One plan in a template: its activity's colour and symbol, name and hours.
struct TemplatePlanRow: View {
    @Environment(\.theme) private var theme
    let title: String
    let activity: Activity?
    let startMinute: Minutes
    let durationMin: DurationMinutes

    var body: some View {
        let ramp = theme.ramp(activity?.color ?? .graphite)
        HStack(spacing: Spacing.md) {
            Image(systemName: activity?.symbol ?? "circle")
                .font(.system(size: 14, weight: .semibold))
                .foregroundStyle(Color(ramp.text))
                .frame(width: 30, height: 30)
                .background(Color(ramp.soft), in: .rect(cornerRadius: Radius.sm))
            Text(title).foregroundStyle(theme.text).lineLimit(1)
            Spacer(minLength: Spacing.sm)
            Text(verbatim: "\(formatMinutes(startMinute)) – \(formatMinutes(startMinute + durationMin))")
                .textVariant(.mono)
                .foregroundStyle(theme.textSecondary)
        }
    }
}
