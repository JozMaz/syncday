import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

struct SignInForm: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Session.self) private var session
    @State private var form = ValidatedForm<CredentialsField>()
    @State private var email = ""
    @State private var password = ""
    @SwiftUI.FocusState private var focus: CredentialsField?
    let onForgot: () -> Void

    var body: some View {
        VStack(spacing: Spacing.md) {
            EmailField(text: $email, error: form.errors[.email])
                .focused($focus, equals: .email)
                .submitLabel(.next)
                .onSubmit { focus = .password }
                .onChange(of: email) { form.edited(.email) }
            PasswordField(label: "Password", text: $password, error: form.errors[.password])
                .focused($focus, equals: .password)
                .submitLabel(.go)
                .onSubmit(submit)
                .onChange(of: password) { form.edited(.password) }
            FormError(message: form.message)
            FilledButton("Sign in", isBusy: form.isBusy, action: submit)
            TextLink("Forgot your password?", action: onForgot)
        }
        .animation(.snappy, value: form.errors)
        .animation(.snappy, value: form.message)
    }

    private func submit() {
        focus = nil
        Task {
            await form.run(validateCredentials(CredentialsInput(email: email, password: password))) {
                session.adopt(try await environment.auth.login(email: email, password: password))
            }
        }
    }
}
