#if DEBUG
import SyncdayCore
import SyncdayData
import Foundation

/// `SYNCDAY_DEMO_INVITES=1` puts an invitation in Settings that can be answered,
/// and a share link with the token `demo` joins; any other token fails like a dead link.
nonisolated extension DemoResponder {
    func pendingInvites() -> [GroupInvite] {
        guard ProcessInfo.processInfo.environment["SYNCDAY_DEMO_INVITES"] == "1" else { return [] }
        return [invite(invitedBy: "Jane Cooper")]
    }

    func answer(_ request: URLRequest) throws -> DemoReply? {
        switch request.url?.lastPathComponent {
        case "decline": return try ok([String: String]())
        case "inspect":
            return Self.token(of: request) == "demo"
                ? try ok(InvitePreview(groupName: "Book club", invitedByName: "Jane Cooper", role: .member, memberCount: 5))
                : try refusal(404, "That invitation has expired or was already used.", code: "not_found")
        case "accept" where request.url?.path == "/v1/invites/accept":
            return Self.token(of: request) == "demo" ? try ok(invite(invitedBy: nil)) : nil
        case "accept": return try ok(invite(invitedBy: nil))
        default: return nil
        }
    }

    private static func token(of request: URLRequest) -> String? {
        let body = request.httpBody ?? request.httpBodyStream.map(read)
        return body.flatMap { try? JSONDecoder().decode([String: String].self, from: $0) }?["token"]
    }

    private func invite(invitedBy: String?) -> GroupInvite {
        GroupInvite(
            id: newId(), groupId: newId(), groupName: "Book club", email: viewer.email ?? "", invitedByName: invitedBy,
            role: .member, status: .pending, expiresAt: timestamp(.now.addingTimeInterval(7 * 86_400)), createdAt: timestamp()
        )
    }

    private static func read(_ stream: InputStream) -> Data {
        var data = Data()
        var buffer = [UInt8](repeating: 0, count: 1024)
        stream.open()
        defer { stream.close() }
        while stream.hasBytesAvailable {
            let count = stream.read(&buffer, maxLength: buffer.count)
            guard count > 0 else { break }
            data.append(buffer, count: count)
        }
        return data
    }
}
#endif
