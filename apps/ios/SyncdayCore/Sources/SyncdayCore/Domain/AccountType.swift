public enum AccountType: String, CaseIterable, Codable, Hashable, Sendable {
    case personal, family, business, group

    /// What the chosen type changes: the look of onboarding and which benefits
    /// are pitched first. It never locks anything away.
    public var profile: AccountProfile {
        switch self {
        case .personal: AccountProfile(symbol: "person.fill", color: .blue, createsGroup: false)
        case .family: AccountProfile(symbol: "figure.2.and.child.holdinghands", color: .pink, createsGroup: true)
        case .business: AccountProfile(symbol: "briefcase.fill", color: .indigo, createsGroup: true)
        case .group: AccountProfile(symbol: "person.3.fill", color: .teal, createsGroup: true)
        }
    }
}

public struct AccountProfile: Hashable, Sendable {
    public let symbol: String
    public let color: ColorKey
    /// Types built around other people start by creating a group for them.
    public let createsGroup: Bool
}
