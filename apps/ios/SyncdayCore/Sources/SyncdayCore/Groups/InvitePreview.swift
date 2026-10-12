/// What a share link leads to, shown before anyone joins: a link can reach the
/// wrong person, or be opened by another app, so joining is always a choice.
public struct InvitePreview: Codable, Hashable, Sendable {
    public var groupName: String
    public var invitedByName: String?
    public var role: GroupRole
    public var memberCount: Int

    public init(groupName: String, invitedByName: String? = nil, role: GroupRole, memberCount: Int) {
        self.groupName = groupName
        self.invitedByName = invitedByName
        self.role = role
        self.memberCount = memberCount
    }
}
