import SyncdayCore

/// The nonces of the last few Apple requests, kept outside any view. A button
/// rebuilt mid-request, or asked twice, would otherwise hold a different nonce
/// from the one Apple wrote into the token, and the server would refuse it.
@MainActor
final class AppleNonceLedger {
    static let shared = AppleNonceLedger()
    private static let kept = 5
    private var recent: [AppleNonce] = []

    func fresh() -> AppleNonce {
        let nonce = AppleNonce.random()
        recent = Array((recent + [nonce]).suffix(Self.kept))
        return nonce
    }

    /// The nonce a token was issued for, matched on the hash Apple wrote into it.
    func nonce(for identityToken: String) -> AppleNonce? {
        guard let hash = AppleNonce.claimedHash(in: identityToken) else { return nil }
        return recent.last { $0.hashed == hash }
    }
}
