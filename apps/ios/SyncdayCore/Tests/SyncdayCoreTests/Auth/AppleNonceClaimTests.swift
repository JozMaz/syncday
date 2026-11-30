import Foundation
import Testing
@testable import SyncdayCore

struct AppleNonceClaimTests {
    private func token(_ claims: [String: Any]) -> String {
        let payload = try! JSONSerialization.data(withJSONObject: claims)
            .base64EncodedString()
            .replacingOccurrences(of: "+", with: "-")
            .replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "=", with: "")
        return "eyJhbGciOiJSUzI1NiJ9.\(payload).c2lnbmF0dXJl"
    }

    @Test func readsTheHashedNonceAppleWroteIn() {
        let nonce = AppleNonce.random()
        #expect(AppleNonce.claimedHash(in: token(["sub": "001", "nonce": nonce.hashed])) == nonce.hashed)
    }

    @Test func findsNothingInATokenWithoutOneOrInSomethingElse() {
        #expect(AppleNonce.claimedHash(in: token(["sub": "001"])) == nil)
        #expect(AppleNonce.claimedHash(in: "not-a-token") == nil)
    }
}
