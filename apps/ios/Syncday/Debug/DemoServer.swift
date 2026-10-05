#if DEBUG
import Foundation

/// Answers the demo app's API calls on the device. Anything it does not know
/// fails the way a dropped connection does, which every screen already handles.
nonisolated final class DemoServer: URLProtocol, @unchecked Sendable {
    static let baseURL = URL(string: "https://demo.syncday.invalid")!

    private static let lock = NSLock()
    nonisolated(unsafe) private static var responder: DemoResponder?

    static func session(_ responder: DemoResponder) -> URLSession {
        lock.withLock { self.responder = responder }
        let config = URLSessionConfiguration.ephemeral
        config.protocolClasses = [DemoServer.self]
        return URLSession(configuration: config)
    }

    override class func canInit(with request: URLRequest) -> Bool { true }
    override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }

    override func startLoading() {
        let responder = Self.lock.withLock { Self.responder }
        guard let url = request.url, let reply = responder?.reply(to: request) else {
            client?.urlProtocol(self, didFailWithError: URLError(.notConnectedToInternet))
            return
        }
        let response = HTTPURLResponse(url: url, statusCode: reply.status, httpVersion: nil, headerFields: ["Content-Type": "application/json"])!
        client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
        client?.urlProtocol(self, didLoad: reply.body)
        client?.urlProtocolDidFinishLoading(self)
    }

    override func stopLoading() {}
}
#endif
