/// What the profile page has to say after an action: a failure, or a note
/// such as "check your inbox".
enum ProfileMessage: Equatable {
    case error(String)
    case notice(String)

    var text: String {
        switch self {
        case .error(let text), .notice(let text): text
        }
    }

    var isError: Bool {
        if case .error = self { true } else { false }
    }
}
