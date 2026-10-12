import SyncdayUI
import SwiftUI

/// Right after signing up with an address: where the confirmation went, and a
/// way to put a typo right before anything else is sent there.
struct EmailSentNote: View {
    @Environment(\.theme) private var theme
    @State private var isChanging = false
    let email: String

    var body: some View {
        VStack(spacing: Spacing.xs) {
            Text("We sent a confirmation link to \(email).")
                .textVariant(.caption)
                .foregroundStyle(theme.textSecondary)
                .multilineTextAlignment(.center)
            TextLink("Wrong address? Change it") { isChanging = true }
        }
        .padding(Spacing.md)
        .frame(maxWidth: .infinity)
        .background(theme.surface, in: .rect(cornerRadius: Radius.lg))
        .sheet(isPresented: $isChanging) {
            NavigationStack {
                ChangeEmailScreen()
                    .toolbar {
                        ToolbarItem(placement: .cancellationAction) {
                            Button(role: .close) { isChanging = false }
                        }
                    }
            }
        }
    }
}
