import Foundation
private func required(_ value: String) -> Bool {
    !value.trimmed.isEmpty
}

private enum NameField { case first, last }

private func nameError(_ value: String, _ field: NameField, isRequired: Bool) -> String? {
    if isRequired, !required(value) {
        return field == .first
            ? String(localized: "First name is required", comment: "Form error") : String(localized: "Last name is required", comment: "Form error")
    }
    if value.trimmed.utf16.count > nameMaxLength {
        return field == .first
            ? String(localized: "First name is too long", comment: "Form error") : String(localized: "Last name is too long", comment: "Form error")
    }
    return nil
}

/// Lengths count UTF-16 units, as the server's JavaScript `length` does, so both
/// sides reject the same input.
private func passwordError(_ password: String) -> String? {
    if password.isEmpty { return String(localized: "Choose a password", comment: "Form error") }
    if password.utf16.count < passwordMinLength { return String(localized: "Use at least \(passwordMinLength) characters", comment: "Form error about password length") }
    if password.utf16.count > passwordMaxLength { return String(localized: "That password is too long", comment: "Form error") }
    // A password of nothing but spaces passes a length check and then cannot be
    // typed back reliably.
    if password.trimmed.isEmpty { return String(localized: "Choose a password", comment: "Form error") }
    return nil
}

private func emailError(_ email: String) -> String? {
    if !required(email) { return String(localized: "Email is required", comment: "Form error") }
    if !isEmail(email) { return String(localized: "Enter a valid email address", comment: "Form error") }
    return nil
}

private func confirmationError(_ confirmPassword: String, _ password: String) -> String? {
    if confirmPassword.isEmpty { return String(localized: "Repeat the password", comment: "Form error") }
    if confirmPassword != password { return String(localized: "The passwords don't match", comment: "Form error") }
    return nil
}

/// The same rules run in the form and again on the server, so the field the
/// interface highlights is the field the server would have rejected.
public func validateRegistration(_ input: RegistrationInput) -> RegistrationErrors {
    var errors: RegistrationErrors = [:]
    errors[.email] = emailError(input.email)
    errors[.password] = passwordError(input.password)
    errors[.confirmPassword] = confirmationError(input.confirmPassword, input.password)
    return errors
}

/// Choosing a password on its own — setting a new one after a reset. The same
/// rules registration applies, so a password that was allowed at sign-up is
/// allowed again here.
public func validateNewPassword(_ input: NewPasswordInput) -> NewPasswordErrors {
    var errors: NewPasswordErrors = [:]
    errors[.password] = passwordError(input.password)
    errors[.confirmPassword] = confirmationError(input.confirmPassword, input.password)
    return errors
}

/// The second step: who the person is, once the account exists. Sign in with
/// Apple has already shared whatever name the person chose to, so there the
/// names are never demanded again, only kept within length.
public func validateProfile(_ input: ProfileInput, namesRequired: Bool = true) -> ProfileErrors {
    var errors: ProfileErrors = [:]
    errors[.firstName] = nameError(input.firstName, .first, isRequired: namesRequired)
    errors[.lastName] = nameError(input.lastName, .last, isRequired: namesRequired)
    return errors
}

public func validateCredentials(_ input: CredentialsInput) -> CredentialsErrors {
    var errors: CredentialsErrors = [:]
    errors[.email] = emailError(input.email)
    if input.password.isEmpty { errors[.password] = String(localized: "Enter your password", comment: "Form error") }
    return errors
}

public func hasErrors<Field>(_ errors: [Field: String]) -> Bool {
    !errors.isEmpty
}
