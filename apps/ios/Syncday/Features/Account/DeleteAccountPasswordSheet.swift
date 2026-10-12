import SyncdayUI
import SwiftUI

/// The password, asked for once more before the account goes, so a phone left
/// unlocked is not enough to delete it.
struct DeleteAccountPasswordSheet: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(\.theme) private var theme
    @State private var password = ""
    @State private var isBusy = false
    @State private var error: String?
    @SwiftUI.FocusState private var focused: Bool
    let delete: (String) async throws -> Void

    var body: some View {
        NavigationStack {
            VStack(alignment: .leading, spacing: Spacing.lg) {
                Text("Enter your password to delete your account.")
                    .textVariant(.body)
                    .foregroundStyle(theme.textSecondary)
                PasswordField(label: "Password", text: $password, error: nil)
                    .focused($focused)
                    .submitLabel(.done)
                    .onSubmit(submit)
                FormError(message: error)
                FilledButton("Delete account", isBusy: isBusy, tint: theme.danger, action: submit)
                    .disabled(password.isEmpty)
                Spacer()
            }
            .padding(.horizontal, Spacing.xl)
            .padding(.vertical, Spacing.lg)
            .background(theme.bg)
            .navigationTitle("Confirm it's you")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(role: .cancel) { dismiss() }
                }
            }
        }
        .presentationDetents([.medium])
        .interactiveDismissDisabled(isBusy)
        .animation(.snappy, value: error)
        .onAppear { focused = true }
    }

    private func submit() {
        guard !password.isEmpty, !isBusy else { return }
        Task {
            isBusy = true
            defer { isBusy = false }
            error = nil
            do {
                try await delete(password)
            } catch {
                self.error = error.isRefusedProof ? String(localized: "That password isn't right.") : error.userMessage
            }
        }
    }
}
