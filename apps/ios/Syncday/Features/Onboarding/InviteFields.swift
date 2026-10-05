import SyncdayUI
import SwiftUI

/// Up to two addresses to invite while the group is being created.
struct InviteFields: View {
    @Environment(\.theme) private var theme
    @Binding var emails: [String]

    var body: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            SectionLabel("Invite people (optional)")
            OnboardingCard {
                ForEach(emails.indices, id: \.self) { index in
                    TextField(
                        "Email", text: $emails[index],
                        prompt: Text(verbatim: "name@example.com").foregroundStyle(theme.textTertiary)
                    )
                        .textContentType(.emailAddress)
                        .keyboardType(.emailAddress)
                        .textInputAutocapitalization(.never)
                        .autocorrectionDisabled()
                }
            }
            Text("Free includes up to 3 people. Each invite opens the share sheet with a link.")
                .textVariant(.caption)
                .foregroundStyle(theme.textTertiary)
                .padding(.horizontal, Spacing.xs)
        }
    }
}
