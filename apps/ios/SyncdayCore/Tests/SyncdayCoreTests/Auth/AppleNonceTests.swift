import Testing
@testable import SyncdayCore

struct AppleNonceTests {
    @Test func hashesTheRawValueAsLowercaseSHA256Hex() {
        #expect(AppleNonce(raw: "abc").hashed == "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad")
    }

    @Test func aRandomNonceIs32BytesOfHexAndNeverRepeats() {
        let first = AppleNonce.random()
        #expect(first.raw.wholeMatch(of: /[0-9a-f]{64}/) != nil)
        #expect(first.hashed.wholeMatch(of: /[0-9a-f]{64}/) != nil)
        #expect(first.hashed != first.raw)
        #expect(AppleNonce.random() != first)
    }
}
