import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// The group as it will look, filling in while the form is being completed.
struct GroupPreviewCard: View {
    @Environment(Session.self) private var session
    @Environment(\.theme) private var theme
    let kind: GroupKind
    let name: String
    let emails: [String]

    var body: some View {
        let ramp = theme.ramp(kind.profile.color)
        VStack(spacing: Spacing.lg) {
            Image(systemName: kind.profile.symbol)
                .font(.system(size: 32))
                .foregroundStyle(Color(ramp.onBase))
                .contentTransition(.symbolEffect(.replace))
                .symbolMotion(.pop, trigger: kind)
                .frame(width: 72, height: 72)
                .background(Color(ramp.base), in: .circle)
            VStack(spacing: Spacing.xs) {
                (name.isEmpty ? Text(kind.namePlaceholder) : Text(verbatim: name))
                    .textVariant(.title)
                    .foregroundStyle(name.isEmpty ? theme.textTertiary : theme.text)
                    .lineLimit(1)
                Text(kind.title).textCase(.uppercase).textVariant(.caption).foregroundStyle(Color(ramp.text))
            }
            HStack(spacing: Spacing.sm) {
                faces
                Text(emails.isEmpty ? "Just you for now" : "You and \(emails.count) invited")
                    .textVariant(.callout)
                    .foregroundStyle(theme.textSecondary)
                    .contentTransition(.numericText())
            }
        }
        .frame(maxWidth: .infinity)
        .padding(Spacing.xl)
        .background {
            RoundedRectangle(cornerRadius: Radius.xl)
                .fill(Color(ramp.soft))
                .strokeBorder(Color(ramp.border))
                .glow(Color(ramp.base), opacity: 0.25, radius: 12, y: 8)
        }
        .animation(.snappy, value: emails)
        .animation(.snappy, value: kind)
    }

    private var faces: some View {
        let me = session.account?.profile
        return HStack(spacing: -8) {
            Avatar(
                initials: initials(me), imageURL: avatarURL(me?.avatarUrl), size: 30,
                ramp: theme.ramp(me.map(profileColour) ?? .blue)
            )
            ForEach(Array(emails.enumerated()), id: \.offset) { index, email in
                Avatar(initials: email.prefix(1).uppercased(), size: 30)
                    .zIndex(-Double(index + 1))
                    .transition(.scale.combined(with: .opacity))
            }
        }
    }
}
