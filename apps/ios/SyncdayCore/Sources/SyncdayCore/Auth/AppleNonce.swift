import CryptoKit
import Foundation

/// Ties an Apple identity token to one sign-in. Apple is handed the hash and
/// writes it into the token; the server is handed the raw value and checks that
/// it hashes to what the token says, so a token lifted from elsewhere is refused.
public struct AppleNonce: Hashable, Sendable {
    public let raw: String

    public init(raw: String) {
        self.raw = raw
    }

    /// 32 bytes from the system's secure generator, as hex.
    public static func random() -> AppleNonce {
        var generator = SystemRandomNumberGenerator()
        return AppleNonce(raw: hex((0..<32).map { _ in UInt8.random(in: .min ... .max, using: &generator) }))
    }

    /// What goes on `ASAuthorizationAppleIDRequest.nonce`: SHA-256, lowercase hex.
    public var hashed: String {
        Self.hex(SHA256.hash(data: Data(raw.utf8)))
    }

    private static func hex(_ bytes: some Sequence<UInt8>) -> String {
        bytes.map { String(format: "%02x", $0) }.joined()
    }
}
