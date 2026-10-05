/// What the server is handed once the form is happy.
public struct RegistrationPayload: Codable, Hashable, Sendable {
    public var email: String
    public var password: String

    public init(email: String, password: String) {
        self.email = email
        self.password = password
    }
}

public struct ProfilePayload: Codable, Hashable, Sendable {
    public var firstName: String
    public var lastName: String

    public init(firstName: String, lastName: String) {
        self.firstName = firstName
        self.lastName = lastName
    }
}

public func toRegistrationPayload(_ input: RegistrationInput) -> RegistrationPayload {
    RegistrationPayload(email: normaliseEmail(input.email), password: input.password)
}

public func toProfilePayload(_ input: ProfileInput) -> ProfilePayload {
    ProfilePayload(firstName: input.firstName.trimmed, lastName: input.lastName.trimmed)
}
