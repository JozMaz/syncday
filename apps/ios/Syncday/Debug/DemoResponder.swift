#if DEBUG
import SyncdayCore
import SyncdayData
import Foundation

nonisolated struct DemoReply: Sendable {
    let status: Int
    let body: Data
}

/// The handful of reads the demo screens make of the server, worked out from
/// the local sample data the way the API works them out from its own.
nonisolated struct DemoResponder: Sendable {
    let database: AppDatabase
    let viewer: Account

    func reply(to request: URLRequest) -> DemoReply? {
        if request.httpMethod == "POST", request.url?.path.hasPrefix("/v1/invites/") == true { return try? answer(request) }
        guard request.httpMethod == "GET", let url = request.url,
              let components = URLComponents(url: url, resolvingAgainstBaseURL: false) else { return nil }
        let path = components.path.split(separator: "/").map(String.init)
        let query = Dictionary((components.queryItems ?? []).map { ($0.name, $0.value ?? "") }, uniquingKeysWith: { first, _ in first })
        do {
            switch path {
            case ["v1", "me"]:
                return try ok(viewer)
            case ["v1", "invites", "pending"]:
                return try ok(["invites": pendingInvites()])
            case _ where path.count == 4 && path[0] == "v1" && path[1] == "groups":
                return try group(path[2], path[3], query)
            default:
                return nil
            }
        } catch {
            return nil
        }
    }

    private func group(_ groupId: Id, _ resource: String, _ query: [String: String]) throws -> DemoReply? {
        let date = { (key: String) in query[key].flatMap(LocalDate.init(parsing:)) }
        switch resource {
        case "availability":
            return try date("date").map { try availability(groupId, on: $0) }
        case "progress":
            guard let from = date("from"), let to = date("to") else { return nil }
            return try progress(groupId, from: from, to: to)
        case "invites":
            return try invites(groupId)
        default:
            return nil
        }
    }

    func ok(_ value: some Encodable) throws -> DemoReply {
        DemoReply(status: 200, body: try JSONEncoder().encode(value))
    }

    func refusal(_ status: Int, _ message: String, code: String) throws -> DemoReply {
        DemoReply(status: status, body: try JSONEncoder().encode(["error": message, "code": code]))
    }
}
#endif
