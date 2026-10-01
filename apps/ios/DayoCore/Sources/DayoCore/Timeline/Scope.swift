/// Everything, only personal events, or one group's. Group ids never collide with the words.
public enum Scope: Hashable, Sendable, Codable, RawRepresentable {
    case all
    case personal
    case group(Id)

    public init(rawValue: String) {
        switch rawValue {
        case "all": self = .all
        case "personal": self = .personal
        default: self = .group(rawValue)
        }
    }

    public var rawValue: String {
        switch self {
        case .all: "all"
        case .personal: "personal"
        case .group(let id): id
        }
    }
}

public func inScope(_ groupId: Id?, _ scope: Scope) -> Bool {
    switch scope {
    case .all: true
    case .personal: groupId == nil
    case .group(let id): groupId == id
    }
}

public func inScope(_ segment: DaySegment, _ scope: Scope) -> Bool {
    inScope(segment.groupId, scope)
}

/// The group a new event created in this scope belongs to.
public func scopeTarget(_ scope: Scope) -> Id? {
    if case .group(let id) = scope { return id }
    return nil
}

/// A remembered scope for a group that is gone falls back to everything.
public func resolveScope(_ stored: String?, _ groupIds: [Id]) -> Scope {
    if stored == "personal" { return .personal }
    if let stored, !stored.isEmpty, groupIds.contains(stored) { return .group(stored) }
    return .all
}
