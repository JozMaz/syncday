import UIKit

/// The system share sheet, presented from code so a run of invitations can be
/// handed over one after another, each waiting for the previous to close.
enum ShareSheet {
    static func present(_ text: String) async {
        guard let presenter = topViewController() else { return }
        await withCheckedContinuation { continuation in
            var isFinished = false
            let controller = UIActivityViewController(activityItems: [text], applicationActivities: nil)
            controller.popoverPresentationController?.sourceView = presenter.view
            controller.completionWithItemsHandler = { _, _, _, _ in
                guard !isFinished else { return }
                isFinished = true
                continuation.resume()
            }
            presenter.present(controller, animated: true)
        }
    }

    private static func topViewController() -> UIViewController? {
        let scene = UIApplication.shared.connectedScenes
            .compactMap { $0 as? UIWindowScene }
            .first { $0.activationState == .foregroundActive }
        var top = scene?.keyWindow?.rootViewController
        while let next = top?.presentedViewController { top = next }
        return top
    }
}
