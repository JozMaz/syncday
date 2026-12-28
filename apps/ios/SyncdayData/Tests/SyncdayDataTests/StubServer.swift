import Foundation
@testable import SyncdayData

/// Answers URLSession requests from a closure, recording what was asked.
/// Each test gets its own session, keyed by a header, so suites can run in parallel.
final class StubServer: @unchecked Sendable {
    struct Request {
        let method: String
        let path: String
        let query: [String: String]
        let authorization: String?
        let json: Any?
        var headers: [String: String] = [:]
    }

    typealias Handler = (Request) -> (status: Int, body: Any?)

    private static let lock = NSLock()
    nonisolated(unsafe) private static var servers: [String: StubServer] = [:]

    private let lock = NSLock()
    private let handler: Handler
    private var recorded: [Request] = []
    let key = UUID().uuidString

    init(_ handler: @escaping Handler) {
        self.handler = handler
        Self.lock.withLock { Self.servers[key] = self }
    }

    var requests: [Request] { lock.withLock { recorded } }

    var session: URLSession {
        let config = URLSessionConfiguration.ephemeral
        config.protocolClasses = [StubProtocol.self]
        config.httpAdditionalHeaders = ["X-Stub": key]
        return URLSession(configuration: config)
    }

    func api(tokens: any TokenStore = MemoryTokenStore(Tokens(accessToken: "a1", refreshToken: "r1")),
             onSignedOut: @escaping @Sendable () -> Void = {}) -> APIClient {
        APIClient(baseURL: URL(string: "https://stub.test")!, session: session, tokens: tokens, onSignedOut: onSignedOut)
    }

    fileprivate static func server(for request: URLRequest) -> StubServer? {
        guard let key = request.value(forHTTPHeaderField: "X-Stub") else { return nil }
        return lock.withLock { servers[key] }
    }

    fileprivate func respond(to request: URLRequest) -> (Int, Data) {
        let url = request.url!
        let components = URLComponents(url: url, resolvingAgainstBaseURL: false)
        let query = Dictionary(uniqueKeysWithValues: (components?.queryItems ?? []).map { ($0.name, $0.value ?? "") })
        let body = request.httpBody ?? request.httpBodyStream.map(Self.read)
        let json = body.flatMap { try? JSONSerialization.jsonObject(with: $0) }
        let entry = Request(
            method: request.httpMethod ?? "GET", path: url.path, query: query,
            authorization: request.value(forHTTPHeaderField: "Authorization"), json: json,
            headers: request.allHTTPHeaderFields ?? [:]
        )
        lock.withLock { recorded.append(entry) }
        let (status, payload) = handler(entry)
        let data = payload.map { try! JSONSerialization.data(withJSONObject: $0) } ?? Data()
        return (status, data)
    }

    private static func read(_ stream: InputStream) -> Data {
        stream.open()
        defer { stream.close() }
        var data = Data()
        var buffer = [UInt8](repeating: 0, count: 4096)
        while stream.hasBytesAvailable {
            let count = stream.read(&buffer, maxLength: buffer.count)
            guard count > 0 else { break }
            data.append(buffer, count: count)
        }
        return data
    }
}

final class StubProtocol: URLProtocol {
    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }

    override func startLoading() {
        guard let server = StubServer.server(for: request) else {
            client?.urlProtocol(self, didFailWithError: URLError(.cannotConnectToHost))
            return
        }
        let (status, data) = server.respond(to: request)
        let response = HTTPURLResponse(url: request.url!, statusCode: status, httpVersion: nil, headerFields: nil)!
        client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
        client?.urlProtocol(self, didLoad: data)
        client?.urlProtocolDidFinishLoading(self)
    }

    override func stopLoading() {}
}
