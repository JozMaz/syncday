import SyncdayCore
import SyncdayUI
import SwiftUI

/// The event in its own colour: what it is, when, how often, how it stands
/// right now, and whose it is.
struct EventHero: View {
    @Environment(Directory.self) private var directory
    @Environment(\.theme) private var theme
    let detail: EventDetail
    let now: Moment

    private static let badge: CGFloat = 30
    private static let watermark: CGFloat = 160

    var body: some View {
        let ramp = theme.ramp(detail.color)
        let symbol = detail.activity?.symbol ?? "circle.fill"

        VStack(alignment: .leading, spacing: Spacing.md) {
            HStack(spacing: Spacing.sm) {
                Image(systemName: symbol)
                    .font(.system(size: 15, weight: .semibold))
                    .foregroundStyle(Color(ramp.onBase))
                    .symbolMotion(.bounce)
                    .frame(width: Self.badge, height: Self.badge)
                    .background(Color(ramp.base), in: .rect(cornerRadius: Radius.sm))
                Text((detail.activity?.name ?? "").uppercased())
                    .textVariant(.caption)
                    .foregroundStyle(Color(ramp.text))
                    .lineLimit(1)
            }

            VStack(alignment: .leading, spacing: Spacing.xs) {
                Text(detail.title).textVariant(.display).foregroundStyle(theme.text).lineLimit(3)
                Text("\(detail.range) · \(detail.duration)").textVariant(.headline).foregroundStyle(theme.textSecondary)
                Text("\(detail.dateLabel) · \(detail.rule.repeatDescription)")
                    .textVariant(.caption)
                    .foregroundStyle(theme.textSecondary)
            }

            if let occurrence = detail.occurrence {
                HeroStatus(occurrence: occurrence, mark: detail.mark, ramp: ramp, now: now)
            }
            SharedBadge(groupId: detail.rule.groupId, authorId: detail.rule.authorId, size: .full)
            if let assigneeId = detail.rule.assigneeId {
                HStack(spacing: Spacing.xs) {
                    PersonAvatar(userId: assigneeId, size: 22)
                    Text("For \(directory.name(of: assigneeId))").textVariant(.caption).foregroundStyle(theme.textTertiary)
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(Spacing.lg)
        .background(alignment: .topTrailing) {
            Image(systemName: symbol)
                .font(.system(size: Self.watermark))
                .foregroundStyle(Color(ramp.base).opacity(0.13))
                .rotationEffect(.degrees(-12))
                .offset(x: 28, y: -24)
                .accessibilityHidden(true)
        }
        .background(Color(ramp.soft))
        .clipShape(.rect(cornerRadius: Radius.xl))
        .overlay(RoundedRectangle(cornerRadius: Radius.xl).strokeBorder(Color(ramp.border)))
    }
}
