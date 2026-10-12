import SyncdayData
import SwiftUI

struct AccountSection: View {
    @Environment(Session.self) private var session
    @State private var confirmingSignOut = false
    @State private var isSigningOut = false

    var body: some View {
        Section {
            SyncStatusRow()
            Button("Sign out", role: .destructive) { confirmingSignOut = true }
                .disabled(isSigningOut)
                .confirmationDialog("Sign out", isPresented: $confirmingSignOut, titleVisibility: .visible) {
                    Button("Sign out", role: .destructive) {
                        Task {
                            isSigningOut = true
                            await session.signOut()
                            isSigningOut = false
                        }
                    }
                    Button("Cancel", role: .cancel) {}
                } message: {
                    Text("Your schedule is removed from this device and comes back when you sign in again. Changes that haven't synced yet are lost if you're offline.")
                }
        }
        .themedRows()
        Section {
            DeleteAccountButton()
        }
        .themedRows()
    }
}
