import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

struct ForgotPasswordForm: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(\.theme) private var theme
    @State private var form = ValidatedForm<CredentialsField>()
    @State private var email = ""
    @State private var isSent = false
    let onDone: () -> Void

    var body: some View {
        VStack(spacing: Spacing.md) {
            if isSent {
                note("If there's an account for that email, a reset link is on its way. It works once and expires in an hour.")
                FilledButton("Back to sign in", action: onDone)
            } else {
                note("Enter the email you signed up with and we'll send you a reset link.")
                EmailField(text: $email, error: form.errors[.email] ?? form.message)
                    .submitLabel(.go)
                    .onSubmit(submit)
                    .onChange(of: email) {
                        form.edited(.email)
                        form.message = nil
                    }
                FilledButton("Send the link", isBusy: form.isBusy, action: submit)
                TextLink("Back to sign in", action: onDone)
            }
        }
        .animation(.snappy, value: isSent)
        .animation(.snappy, value: form.errors)
        .sensoryFeedback(.success, trigger: isSent) { _, sent in sent }
    }

    private func note(_ text: LocalizedStringKey) -> some View {
        Text(text)
            .textVariant(.body)
            .foregroundStyle(theme.textSecondary)
            .frame(maxWidth: .infinity, alignment: .leading)
    }

    private func submit() {
        let found: [CredentialsField: String] = isEmail(email)
            ? [:] : [.email: String(localized: "Enter a valid email address")]
        Task {
            await form.run(found) {
                try await environment.accountEndpoints.forgotPassword(email: email)
                // The answer is the same either way, so this says what was done
                // rather than whether the address is known.
                isSent = true
            }
        }
    }
}
