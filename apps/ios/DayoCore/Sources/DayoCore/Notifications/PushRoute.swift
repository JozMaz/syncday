/// Where tapping a server notification should land.
public enum PushRoute: Hashable, Sendable {
    case settings
    case today
    case event(ruleId: Id)
    case group(Id)

    /// Reads the `type`, `groupId` and `ruleId` the server puts in the payload;
    /// nil for anything it does not know.
    public init?(_ data: [String: String]) {
        switch data["type"] {
        case "invite": self = .settings
        case "event": self = data["ruleId"].map { .event(ruleId: $0) } ?? .today
        case "member", "note":
            guard let groupId = data["groupId"] else { return nil }
            self = .group(groupId)
        default: return nil
        }
    }
}
