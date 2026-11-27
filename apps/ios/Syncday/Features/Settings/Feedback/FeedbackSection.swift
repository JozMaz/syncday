import SyncdayUI
import SwiftUI

/// Near the foot of Settings: an idea or a problem straight to whoever makes
/// Syncday, a rating in the App Store, or a plain email.
struct FeedbackSection: View {
    private static let review = URL(string: "https://apps.apple.com/app/id6819170599?action=write-review")!
    private static let mail = URL(string: "mailto:support@getsyncday.com?subject=Syncday")!

    var body: some View {
        Section {
            NavigationLink {
                FeedbackScreen()
            } label: {
                FeedbackRow(title: "Share an idea or a problem", symbol: "lightbulb.fill")
            }
            .accessibilityIdentifier("feedback-row")
            Link(destination: Self.review) {
                FeedbackRow(title: "Rate Syncday on the App Store", symbol: "star.fill", opensElsewhere: true)
            }
            Link(destination: Self.mail) {
                FeedbackRow(title: "Email us", symbol: "envelope.fill", opensElsewhere: true)
            }
        } header: {
            Text("Help us improve Syncday")
        } footer: {
            Text("Every message is read by the person who makes Syncday.")
        }
        .themedRows()
    }
}

private struct FeedbackRow: View {
    @Environment(\.theme) private var theme
    let title: LocalizedStringResource
    let symbol: String
    var opensElsewhere = false

    var body: some View {
        HStack(spacing: Spacing.sm) {
            Image(systemName: symbol).foregroundStyle(theme.accent).frame(width: 24)
            Text(title).foregroundStyle(theme.text)
            Spacer(minLength: Spacing.sm)
            if opensElsewhere {
                Image(systemName: "arrow.up.right").font(.footnote.weight(.semibold)).foregroundStyle(theme.textTertiary)
            }
        }
    }
}
