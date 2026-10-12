import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

struct RegisterForm: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Session.self) private var session
    @State private var form = ValidatedForm<RegistrationField>()
    @State private var email = ""
    @State private var password = ""
    @State private var confirmPassword = ""
    @SwiftUI.FocusState private var focus: RegistrationField?

    var body: some View {
        VStack(spacing: Spacing.md) {
            EmailField(text: $email, error: form.errors[.email])
                .focused($focus, equals: .email)
                .submitLabel(.next)
                .onSubmit { focus = .password }
                .onChange(of: email) { form.edited(.email) }
            if focus != .email { EmailSuggestionLink(email: $email) }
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
            FilledButton("Create account", isBusy: form.isBusy, action: submit)
        }
        .animation(.snappy, value: form.errors)
        .animation(.snappy, value: form.message)
        .animation(.snappy, value: focus)
    }

    private func submit() {
        focus = nil
        let input = RegistrationInput(email: email, password: password, confirmPassword: confirmPassword)
        Task {
            await form.run(validateRegistration(input)) {
                session.adopt(try await environment.auth.register(email: email, password: password))
            }
        }
    }
}
