import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// Choosing a new password from the link in a reset email. It carries no session
/// of its own; afterwards the person signs in with the new password.
struct ResetPasswordScreen: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(\.dismiss) private var dismiss
    @Environment(\.theme) private var theme
    @State private var form = ValidatedForm<NewPasswordField>()
    @State private var password = ""
    @State private var confirmPassword = ""
    @State private var isDone = false
    @SwiftUI.FocusState private var focus: NewPasswordField?
    let token: String

    var body: some View {
        EmailLinkSheet(title: "Choose a new password") {
            if isDone {
                note("Your password has been changed. Sign in with it.")
                FilledButton("Back to sign in") { dismiss() }
            } else {
                note("This signs you out everywhere else.")
                PasswordField(label: "Password", text: $password, error: form.errors[.password], isNew: true)
                    .focused($focus, equals: .password)
                    .submitLabel(.next)
                    .onSubmit { focus = .confirmPassword }
                    .onChange(of: password) { form.edited(.password) }
                PasswordField(
                    label: "Repeat password", text: $confirmPassword, error: form.errors[.confirmPassword], isNew: true
                )
                .focused($focus, equals: .confirmPassword)
                .submitLabel(.go)
                .onSubmit(submit)
                .onChange(of: confirmPassword) { form.edited(.confirmPassword) }
                FormError(message: form.message)
                FilledButton("Save password", isBusy: form.isBusy, action: submit)
            }
        }
        .animation(.snappy, value: isDone)
        .animation(.snappy, value: form.errors)
        .animation(.snappy, value: form.message)
        .sensoryFeedback(.success, trigger: isDone) { _, done in done }
        .interactiveDismissDisabled(form.isBusy)
    }

    private func note(_ text: LocalizedStringKey) -> some View {
        Text(text).textVariant(.body).foregroundStyle(theme.textSecondary)
    }

    private func submit() {
        focus = nil
        let input = NewPasswordInput(password: password, confirmPassword: confirmPassword)
        Task {
            await form.run(validateNewPassword(input)) {
                try await environment.accountEndpoints.resetPassword(token: token, password: password)
                isDone = true
            }
        }
    }
}
