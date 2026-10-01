import DayoCore
import DayoData
import DayoUI
import SwiftUI

struct EmailAuthForm: View {
    enum Mode { case register, signIn }

    @Environment(AppEnvironment.self) private var environment
    @Environment(Session.self) private var session
    @Environment(\.theme) private var theme
    @Binding var mode: Mode
    @State private var email = ""
    @State private var password = ""
    @State private var confirmPassword = ""
    @State private var errors: [String: String] = [:]
    @State private var message: String?
    @State private var isBusy = false

    var body: some View {
        VStack(spacing: Spacing.md) {
            LabeledField("Email", text: $email, error: errors["email"])
                .textContentType(.emailAddress)
                .keyboardType(.emailAddress)
                .textInputAutocapitalization(.never)
            LabeledField("Password", text: $password, error: errors["password"], secure: true)
                .textContentType(mode == .register ? .newPassword : .password)
            if mode == .register {
                LabeledField("Repeat password", text: $confirmPassword, error: errors["confirmPassword"], secure: true)
                    .textContentType(.newPassword)
            }
            if let message {
                Text(message).textVariant(.caption).foregroundStyle(theme.danger)
            }
            FilledButton(mode == .register ? "Create account" : "Sign in", isBusy: isBusy) {
                Task { await submit() }
            }
            Button(mode == .register ? "Already have an account? Sign in" : "New here? Create an account") {
                mode = mode == .register ? .signIn : .register
                errors = [:]
                message = nil
            }
            .textVariant(.callout)
        }
    }

    private func submit() async {
        message = nil
        errors = switch mode {
        case .register:
            validateRegistration(RegistrationInput(email: email, password: password, confirmPassword: confirmPassword))
                .reduce(into: [:]) { $0[$1.key.rawValue] = $1.value }
        case .signIn:
            validateCredentials(CredentialsInput(email: email, password: password))
                .reduce(into: [:]) { $0[$1.key.rawValue] = $1.value }
        }
        guard errors.isEmpty else { return }
        isBusy = true
        defer { isBusy = false }
        do {
            let account = switch mode {
            case .register: try await environment.auth.register(email: email, password: password)
            case .signIn: try await environment.auth.login(email: email, password: password)
            }
            session.adopt(account)
        } catch let error as APIError where !error.fields.isEmpty {
            errors = error.fields
        } catch {
            message = error.userMessage
        }
    }
}
