/// What deleting the account or changing its address asks for: proof, given
/// just now, that the person holding the phone owns the account.
public enum IdentityProof: Encodable, Sendable {
    case password(String)
    /// A fresh code from running Sign in with Apple again.
    case apple(authorizationCode: String)

    private enum CodingKeys: String, CodingKey {
        case password, appleAuthorizationCode
    }

    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        switch self {
        case .password(let password): try container.encode(password, forKey: .password)
        case .apple(let code): try container.encode(code, forKey: .appleAuthorizationCode)
        }
    }
}
