import SyncdayCore
import SyncdayUI
import SwiftUI

/// Addresses to invite as the group is created, each with its own line.
struct InviteEmails: View {
    @Environment(\.theme) private var theme
    @Binding var emails: [EmailDraft]
    /// Seats left beside the owner under the owner's plan.
    let seats: Int
    let maxPeople: Int

    var body: some View {
        Section {
            ForEach($emails) { $email in
                EmailLine(email: $email) {
                    withAnimation { emails.removeAll { $0.id == email.id } }
                }
            }
            if emails.count < seats {
                Button {
                    withAnimation { emails.append(EmailDraft()) }
                } label: {
                    Label("Add someone", systemImage: "plus.circle.fill").foregroundStyle(theme.accent)
                }
            }
        } header: {
            Text("Invite people")
        } footer: {
            Text("Each invitation opens the share sheet with a link. Up to \(maxPeople) people with your plan.")
        }
        .themedRows()
    }
}

private struct EmailLine: View {
    @Environment(\.theme) private var theme
    @Binding var email: EmailDraft
    let onRemove: () -> Void

    var body: some View {
        HStack(spacing: Spacing.md) {
            Image(systemName: email.isValid ? "checkmark.circle.fill" : "envelope")
                .font(.system(size: 18))
                .foregroundStyle(email.isValid ? Color(theme.ramp(.green).base) : theme.accent)
                .contentTransition(.symbolEffect(.replace))
                .symbolMotion(.pop, trigger: email.isValid)
                .frame(width: 24)
            TextField("Email", text: $email.text, prompt: Text(verbatim: "name@example.com").foregroundStyle(theme.textTertiary))
                .foregroundStyle(theme.text)
                .keyboardType(.emailAddress)
                .textContentType(.emailAddress)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
            Button(action: onRemove) {
                Image(systemName: "minus.circle.fill").font(.system(size: 18)).foregroundStyle(theme.textTertiary)
            }
            .buttonStyle(.borderless)
            .accessibilityLabel("Remove")
        }
        .sensoryFeedback(.success, trigger: email.isValid) { _, valid in valid }
        .transition(.opacity.combined(with: .move(edge: .top)))
    }
}
