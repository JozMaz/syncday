public let passwordMinLength = 8
public let passwordMaxLength = 200
public let nameMaxLength = 80

/// Creating the account asks for as little as possible; the name and photo come
/// afterwards, in a step Apple and Google can fill in on the person's behalf.
public struct RegistrationInput: Hashable, Sendable {
    public var email: String
    public var password: String
    public var confirmPassword: String

    public init(email: String, password: String, confirmPassword: String) {
        self.email = email
        self.password = password
        self.confirmPassword = confirmPassword
    }
}

public struct ProfileInput: Hashable, Sendable {
    public var firstName: String
    public var lastName: String

    public init(firstName: String, lastName: String) {
        self.firstName = firstName
        self.lastName = lastName
    }
}

public struct NewPasswordInput: Hashable, Sendable {
    public var password: String
    public var confirmPassword: String

    public init(password: String, confirmPassword: String) {
        self.password = password
        self.confirmPassword = confirmPassword
    }
}

public struct CredentialsInput: Hashable, Sendable {
    public var email: String
    public var password: String

    public init(email: String, password: String) {
        self.email = email
        self.password = password
    }
}

public enum RegistrationField: String, CaseIterable, Hashable, Sendable {
    case email, password, confirmPassword
}

public enum ProfileField: String, CaseIterable, Hashable, Sendable {
    case firstName, lastName
}

public enum NewPasswordField: String, CaseIterable, Hashable, Sendable {
    case password, confirmPassword
}

public enum CredentialsField: String, CaseIterable, Hashable, Sendable {
    case email, password
}

public typealias RegistrationErrors = [RegistrationField: String]
public typealias ProfileErrors = [ProfileField: String]
public typealias NewPasswordErrors = [NewPasswordField: String]
public typealias CredentialsErrors = [CredentialsField: String]
