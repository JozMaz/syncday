import AuthenticationServices
import UIKit

/// Runs Sign in with Apple again with no button, for a step that needs proof
/// that the person holding the phone owns the account. Hands back the fresh
/// authorization code, or nil when they cancel.
final class AppleReauthorization: NSObject, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    private let anchor: ASPresentationAnchor
    private var controller: ASAuthorizationController?
    private var continuation: CheckedContinuation<String?, any Error>?

    private init(anchor: ASPresentationAnchor) {
        self.anchor = anchor
    }

    static func authorizationCode() async throws -> String? {
        let window = UIApplication.shared.connectedScenes.lazy.compactMap { ($0 as? UIWindowScene)?.keyWindow }.first
        guard let window else { return nil }
        return try await AppleReauthorization(anchor: window).run()
    }

    private func run() async throws -> String? {
        let controller = ASAuthorizationController(authorizationRequests: [ASAuthorizationAppleIDProvider().createRequest()])
        controller.delegate = self
        controller.presentationContextProvider = self
        self.controller = controller
        return try await withCheckedThrowingContinuation { continuation in
            self.continuation = continuation
            controller.performRequests()
        }
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        let credential = authorization.credential as? ASAuthorizationAppleIDCredential
        finish(.success(credential?.authorizationCode.flatMap { String(data: $0, encoding: .utf8) }))
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: any Error) {
        finish((error as? ASAuthorizationError)?.code == .canceled ? .success(nil) : .failure(error))
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        anchor
    }

    private func finish(_ result: Result<String?, any Error>) {
        continuation?.resume(with: result)
        continuation = nil
        controller = nil
    }
}
