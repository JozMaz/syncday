import AuthenticationServices
import SyncdayData

/// Signs out once the person stops using Sign in with Apple for Syncday in
/// Settings, whether that happens while the app runs or while it was closed.
struct AppleCredentialWatch {
    let session: Session
    let storage: any KeyValueStore

    func run() async {
        await check()
        for await _ in NotificationCenter.default.notifications(named: ASAuthorizationAppleIDProvider.credentialRevokedNotification) {
            await check()
        }
    }

    private func check() async {
        guard session.account != nil, let user = AppleUserStore(storage).read(),
              (try? await ASAuthorizationAppleIDProvider().credentialState(forUserID: user)) == .revoked
        else { return }
        await session.signOut()
    }
}
