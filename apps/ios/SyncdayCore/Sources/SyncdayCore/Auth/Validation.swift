private func required(_ value: String) -> Bool {
    !value.trimmed.isEmpty
}

private func nameError(_ value: String, _ label: String) -> String? {
    if !required(value) { return "\(label) is required" }
    if value.trimmed.utf16.count > nameMaxLength { return "\(label) is too long" }
    return nil
}

/// Lengths count UTF-16 units, as the server's JavaScript `length` does, so both
/// sides reject the same input.
private func passwordError(_ password: String) -> String? {
    if password.isEmpty { return "Choose a password" }
    if password.utf16.count < passwordMinLength { return "Use at least \(passwordMinLength) characters" }
    if password.utf16.count > passwordMaxLength { return "That password is too long" }
    // A password of nothing but spaces passes a length check and then cannot be
    // typed back reliably.
    if password.trimmed.isEmpty { return "Choose a password" }
    return nil
}

private func emailError(_ email: String) -> String? {
    if !required(email) { return "Email is required" }
    if !isEmail(email) { return "That does not look like an email address" }
    return nil
}

private func confirmationError(_ confirmPassword: String, _ password: String) -> String? {
    if confirmPassword.isEmpty { return "Repeat the password" }
    if confirmPassword != password { return "The passwords do not match" }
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

/// The second step: who the person is, once the account exists.
public func validateProfile(_ input: ProfileInput) -> ProfileErrors {
    var errors: ProfileErrors = [:]
    errors[.firstName] = nameError(input.firstName, "First name")
    errors[.lastName] = nameError(input.lastName, "Last name")
    return errors
}

public func validateCredentials(_ input: CredentialsInput) -> CredentialsErrors {
    var errors: CredentialsErrors = [:]
    errors[.email] = emailError(input.email)
    if input.password.isEmpty { errors[.password] = "Enter your password" }
    return errors
}

public func hasErrors<Field>(_ errors: [Field: String]) -> Bool {
    !errors.isEmpty
}
