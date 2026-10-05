import SyncdayCore
import SyncdayUI
import SwiftUI

/// The newest announcement from someone else, until it has been read.
struct AnnouncementBanner: View {
    @Environment(Directory.self) private var directory
    @Environment(\.theme) private var theme
    @AppStorage(SeenNotes.seenUntilKey) private var seenUntil = ""
    /// Newest first.
    let notes: [GroupNote]

    var body: some View {
        if let latest = notes.first(where: { !directory.isViewer($0.authorId) }), latest.createdAt > seenUntil {
            HStack(alignment: .top, spacing: Spacing.md) {
                Image(systemName: "megaphone.fill")
                    .font(.system(size: 20, weight: .semibold))
                    .foregroundStyle(theme.accent)
                    .symbolMotion(.bounce)
                VStack(alignment: .leading, spacing: Spacing.xs) {
                    Text(latest.text).textVariant(.body).foregroundStyle(theme.text)
                    Text("From \(directory.name(of: latest.authorId)) · \(directory.group(latest.groupId)?.group.name ?? "")")
                        .textVariant(.caption)
                        .foregroundStyle(theme.textTertiary)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                Button("Dismiss", systemImage: "xmark") { withAnimation(.smooth) { seenUntil = latest.createdAt } }
                    .labelStyle(.iconOnly)
                    .font(.system(size: 13, weight: .semibold))
                    .foregroundStyle(theme.textTertiary)
                    .frame(width: 28, height: 28)
                    .padding(Spacing.sm)
                    .contentShape(.rect)
                    .padding(-Spacing.sm)
                    .buttonStyle(.plain)
            }
            .glassCard()
            .appear()
            .sensoryFeedback(.selection, trigger: seenUntil)
            .transition(.opacity.combined(with: .scale(scale: 0.97)))
        }
    }
}
