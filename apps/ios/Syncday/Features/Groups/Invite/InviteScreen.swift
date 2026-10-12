import SyncdayData
import SyncdayUI
import SwiftUI

/// Where a shared invite link lands. Signed out, it asks for an account first
/// and shows the invitation the moment there is one, so the link never has to
/// be opened twice.
struct InviteScreen: View {
    @Environment(Session.self) private var session
    @Environment(\.dismiss) private var dismiss
    @Environment(\.theme) private var theme
    let token: String

    var body: some View {
        NavigationStack {
            Group {
                if session.account == nil {
                    AuthScreen().safeAreaInset(edge: .top, spacing: 0) { signInNote }
                } else {
                    InviteJoin(token: token)
                }
            }
            .navigationTitle("Invitation")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Close", systemImage: "xmark") { dismiss() }
                }
            }
        }
    }

    private var signInNote: some View {
        Label("Sign in or create an account to accept this invitation.", systemImage: "person.2.badge.plus")
            .textVariant(.callout)
            .foregroundStyle(theme.text)
            .glassCard(radius: Radius.lg, tint: theme.accentSoft)
            .padding(.horizontal, Spacing.gutter)
            .padding(.top, Spacing.sm)
    }
}
