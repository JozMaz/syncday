import SyncdayCore
import Foundation

/// The signed-in person, as the server's `toAccount` describes them.
public struct Account: Codable, Hashable, Sendable {
    public var id: Id
    public var email: String?
    public var firstName: String?
    public var lastName: String?
    public var avatarUrl: String?
    /// Their disc colour behind the initials, when there is no picture.
    public var color: ColorKey
    /// False for an address typed into the form; Apple and Google vouch for theirs.
    public var emailVerified: Bool
    /// False until the profile step has been through; it gates the app, not sign-in.
    public var onboarded: Bool
    public var plan: Plan
    /// Nil until they have said how they will use the app.
    public var accountType: AccountType?
    /// How they prove it is them before the account is deleted. Nil in an
    /// account stored before the server said.
    public var hasPassword: Bool?
    public var signsInWithApple: Bool?

    public init(
        id: Id, email: String? = nil, firstName: String? = nil, lastName: String? = nil, avatarUrl: String? = nil,
        color: ColorKey, emailVerified: Bool = false, onboarded: Bool = false, plan: Plan = .free,
        accountType: AccountType? = nil, hasPassword: Bool? = nil, signsInWithApple: Bool? = nil
    ) {
        self.id = id
        self.email = email
        self.firstName = firstName
        self.lastName = lastName
        self.avatarUrl = avatarUrl
        self.color = color
        self.emailVerified = emailVerified
        self.onboarded = onboarded
        self.plan = plan
        self.accountType = accountType
        self.hasPassword = hasPassword
        self.signsInWithApple = signsInWithApple
    }

    /// The signed-in account seen as a profile, so it draws like anybody else's.
    public var profile: Profile {
        Profile(id: id, email: email, firstName: firstName, lastName: lastName, avatarUrl: avatarUrl, color: color, updatedAt: "")
    }
}

/// The account survives relaunches so the app can render before the network answers.
public struct AccountStore: Sendable {
    static let key = "auth.account"
    private let storage: any KeyValueStore

    public init(_ storage: any KeyValueStore) {
        self.storage = storage
    }

    public func read() -> Account? {
        storage.data(forKey: Self.key).flatMap { try? JSONDecoder().decode(Account.self, from: $0) }
    }

    public func write(_ account: Account) {
        storage.set(try? JSONEncoder().encode(account), forKey: Self.key)
    }

    public func clear() {
        storage.set(nil as Data?, forKey: Self.key)
    }
}
