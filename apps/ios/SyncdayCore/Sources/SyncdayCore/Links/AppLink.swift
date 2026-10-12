import Foundation

/// A link from outside the app that carries a one-time secret.
public enum AppLink: Hashable, Sendable {
    case invite(token: String)
    case resetPassword(token: String)
    case verifyEmail(token: String)
    case changeEmail(token: String)

    public static let customScheme = "syncday"

    /// Universal links, `https://<host>/l/<kind>#<token>`, are bound to the app
    /// by the server's apple-app-site-association, and the token rides in the
    /// fragment, which never reaches a server log. The custom scheme
    /// `syncday://invite/<token>` stays for invitations shared before them: any
    /// app can claim the scheme, but an invitation still asks before joining.
    public init?(_ url: URL, host: String) {
        switch url.scheme?.lowercased() {
        case "https":
            guard url.host()?.lowercased() == host.lowercased(), url.port == nil, url.user() == nil,
                  url.query() == nil, url.pathComponents.count == 3, url.pathComponents[1] == "l",
                  let token = url.fragment(percentEncoded: false), Self.isToken(token)
            else { return nil }
            switch url.pathComponents[2] {
            case "invite": self = .invite(token: token)
            case "reset": self = .resetPassword(token: token)
            case "verify": self = .verifyEmail(token: token)
            case "email": self = .changeEmail(token: token)
            default: return nil
            }
        case Self.customScheme:
            let parts = url.pathComponents
            guard url.host() == "invite", parts.count == 2, Self.isToken(parts[1]) else { return nil }
            self = .invite(token: parts[1])
        default:
            return nil
        }
    }

    /// The server's tokens are base64url; anything else is not one of ours.
    static func isToken(_ value: String) -> Bool {
        value.wholeMatch(of: /[A-Za-z0-9_-]{1,512}/) != nil
    }
}
