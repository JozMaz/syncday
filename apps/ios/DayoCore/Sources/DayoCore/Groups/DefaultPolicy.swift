extension AccountType {
    /// Who may plan in the first group this type sets up: a family plans
    /// together, a business lets its leads plan, a club's coach plans.
    public var defaultEventPolicy: EventPolicy {
        switch self {
        case .personal, .family: .everyone
        case .business: .editors
        case .group: .owner
        }
    }
}
