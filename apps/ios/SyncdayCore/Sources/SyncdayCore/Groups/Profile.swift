import Foundation
/// The part of another person the app ever needs to draw.
public struct Profile: Identifiable, Codable, Hashable, Sendable {
    public var id: Id
    public var email: String?
    public var firstName: String?
    public var lastName: String?
    public var avatarUrl: String?
    /// Nil until they pick one; `profileColour` fills in a stable default.
    public var color: ColorKey?
    public var updatedAt: Timestamp

    public init(
        id: Id, email: String? = nil, firstName: String? = nil, lastName: String? = nil,
        avatarUrl: String? = nil, color: ColorKey? = nil, updatedAt: Timestamp
    ) {
        self.id = id
        self.email = email
        self.firstName = firstName
        self.lastName = lastName
        self.avatarUrl = avatarUrl
        self.color = color
        self.updatedAt = updatedAt
    }

    public func encode(to encoder: any Encoder) throws {
        var container = encoder.container(keyedBy: CodingKeys.self)
        try container.encode(id, forKey: .id)
        try container.encode(email, forKey: .email)
        try container.encode(firstName, forKey: .firstName)
        try container.encode(lastName, forKey: .lastName)
        try container.encode(avatarUrl, forKey: .avatarUrl)
        try container.encode(color, forKey: .color)
        try container.encode(updatedAt, forKey: .updatedAt)
    }
}

/// A colour for someone who has never chosen one, derived from their id so it is
/// the same on every device and every account gets a different one without
/// anything being stored. FNV-1a because it spreads short strings evenly, which
/// sequential ids are.
public func defaultProfileColour(_ id: Id) -> ColorKey {
    let keys = ColorKey.allCases
    return keys[Int(hashId(id) % UInt32(keys.count))]
}

/// Hashes UTF-16 code units, as `charCodeAt` does, so every client agrees.
private func hashId(_ id: Id) -> UInt32 {
    var hash: UInt32 = 0x811c9dc5
    for unit in id.utf16 {
        hash ^= UInt32(unit)
        hash = hash &* 0x01000193
    }
    return hash
}

/// Greys and browns would read as "personal"; a group always gets a clear hue.
private let groupColours: [ColorKey] = [
    .coral, .orange, .amber, .green, .teal, .sky, .indigo, .violet, .magenta, .rose,
]

/// Stable per group without storing anything: derived from its id.
public func groupColour(id: Id) -> ColorKey {
    groupColours[Int(hashId(id) % UInt32(groupColours.count))]
}

public func groupColour(_ group: ScheduleGroup) -> ColorKey {
    groupColour(id: group.id)
}

/// What to actually paint: their choice, or the one they were given.
public func profileColour(id: Id, color: ColorKey?) -> ColorKey {
    color ?? defaultProfileColour(id)
}

public func profileColour(_ profile: Profile) -> ColorKey {
    profileColour(id: profile.id, color: profile.color)
}

public func fullName(firstName: String?, lastName: String?) -> String? {
    let parts = [firstName, lastName].compactMap { $0 }.filter { !$0.isEmpty }
    return parts.isEmpty ? nil : parts.joined(separator: " ")
}

public func fullName(_ profile: Profile) -> String? {
    fullName(firstName: profile.firstName, lastName: profile.lastName)
}

/// Falls back through name, then email, so a row never renders as blank.
public func displayName(_ profile: Profile?) -> String {
    guard let profile else { return String(localized: "Someone", comment: "A person whose name is unknown") }
    return fullName(profile) ?? profile.email ?? String(localized: "Someone", comment: "A person whose name is unknown")
}

public func initials(_ profile: Profile?) -> String {
    guard let profile else { return "?" }
    if let name = fullName(profile) {
        return name
            .split(separator: " ", omittingEmptySubsequences: false)
            .prefix(2)
            .map { $0.first.map { String($0).uppercased() } ?? "" }
            .joined()
    }
    return profile.email?.first.map { String($0).uppercased() } ?? "?"
}
