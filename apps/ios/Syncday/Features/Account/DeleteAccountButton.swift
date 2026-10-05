import SyncdayData
import SwiftUI

/// The account's last row. Two steps, because nothing it removes comes back.
struct DeleteAccountButton: View {
    @Environment(Session.self) private var session
    @State private var confirming = false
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
            Button("Delete account", role: .destructive, action: delete)
            Button("Cancel", role: .cancel) {}
        } message: {
            Text(
                "Your plans, habits and history are deleted for good, and groups you own are deleted for everyone in them. This does not cancel a subscription: manage that in the App Store."
            )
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

    private func delete() {
        Task {
            isDeleting = true
            defer { isDeleting = false }
            do {
                try await session.deleteAccount()
            } catch {
                failure = error.userMessage
            }
        }
    }
}
