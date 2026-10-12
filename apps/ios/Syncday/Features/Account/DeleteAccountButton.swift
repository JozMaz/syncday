import SyncdayData
import SwiftUI

/// The account's last row. Nothing it removes comes back, so after the
/// confirmation it asks for proof that the owner is holding the phone: the
/// password, or Sign in with Apple run again.
struct DeleteAccountButton: View {
    @Environment(Session.self) private var session
    @State private var confirming = false
    @State private var askingPassword = false
    @State private var isDeleting = false
    @State private var failure: String?

    var body: some View {
        Button(role: .destructive) { confirming = true } label: {
            HStack {
                Text("Delete account")
                if isDeleting {
                    Spacer()
                    ProgressView()
                }
            }
        }
        .disabled(isDeleting)
        .confirmationDialog("Delete your account?", isPresented: $confirming, titleVisibility: .visible) {
            Button("Delete account", role: .destructive, action: proveOwnership)
            Button("Cancel", role: .cancel) {}
        } message: {
            Text(
                "Your plans, habits and history are deleted for good, and groups you own are deleted for everyone in them. Deleting your account doesn't cancel a subscription. Cancel it in your iPhone's Settings."
            )
        }
        .sheet(isPresented: $askingPassword) {
            DeleteAccountPasswordSheet { password in try await session.deleteAccount(.password(password)) }
        }
        .alert("Your account could not be deleted", isPresented: isFailing) {
            Button("OK", role: .cancel) {}
        } message: {
            Text(failure ?? "")
        }
        .sensoryFeedback(.warning, trigger: confirming) { _, now in now }
    }

    private var isFailing: Binding<Bool> {
        Binding { failure != nil } set: { if !$0 { failure = nil } }
    }

    /// The account is read afresh first, so it is asked for the proof the
    /// server will want even when it was set up on another device.
    private func proveOwnership() {
        Task {
            isDeleting = true
            defer { isDeleting = false }
            await session.refresh()
            if session.account?.signsInWithApple == true {
                await deleteWithApple()
            } else {
                askingPassword = true
            }
        }
    }

    private func deleteWithApple() async {
        do {
            guard let code = try await AppleReauthorization.authorizationCode() else { return }
            try await session.deleteAccount(.apple(authorizationCode: code))
        } catch {
            failure = error.isRefusedProof
                ? String(localized: "Apple couldn't confirm it's you. Try again.")
                : error.userMessage
        }
    }
}
