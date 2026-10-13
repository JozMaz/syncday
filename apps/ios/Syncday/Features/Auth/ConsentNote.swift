import SyncdayUI
import SwiftUI

/// What creating an account agrees to, with both documents a tap away.
struct ConsentNote: View {
    @Environment(\.theme) private var theme

    private var note: AttributedString {
        let markdown = String(
            localized: "By continuing, you agree to the [Terms of Use](\(LegalLink.terms.url.absoluteString)) and the [Privacy Policy](\(LegalLink.privacy.url.absoluteString)).",
            comment: "Under the sign-up buttons. Keep the Markdown links: [text](%@)"
        )
        return (try? AttributedString(markdown: markdown)) ?? AttributedString(markdown)
    }

    var body: some View {
        Text(note)
            .textVariant(.caption)
            .foregroundStyle(theme.textTertiary)
            .tint(theme.textSecondary)
            .multilineTextAlignment(.center)
    }
}
