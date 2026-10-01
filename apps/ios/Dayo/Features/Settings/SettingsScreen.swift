import DayoData
import DayoUI
import SwiftUI

/// A first cut of Settings: who is signed in, how sync is doing, and signing out.
struct SettingsScreen: View {
    @Environment(Session.self) private var session
    @Environment(SyncCoordinator.self) private var sync
    @Environment(\.theme) private var theme
    @State private var confirmSignOut = false

    var body: some View {
        NavigationStack {
            List {
                Section {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(session.account.map { [$0.firstName, $0.lastName].compactMap { $0 }.joined(separator: " ") } ?? "")
                            .textVariant(.headline)
                        Text(session.account?.email ?? "").textVariant(.caption).foregroundStyle(theme.textSecondary)
                    }
                }
                Section("Account") {
                    Button {
                        Task { await sync.syncNow() }
                    } label: {
                        LabeledContent("Sync", value: syncStatus)
                    }
                    .disabled(sync.isRunning)
                    Button("Sign out", role: .destructive) { confirmSignOut = true }
                }
            }
            .navigationTitle("Settings")
            .confirmationDialog("Sign out of Dayo?", isPresented: $confirmSignOut, titleVisibility: .visible) {
                Button("Sign out", role: .destructive) { Task { await session.signOut() } }
            }
        }
    }

    private var syncStatus: String {
        if sync.isRunning { return String(localized: "Syncing…") }
        switch sync.outcome {
        case .synced?: return String(localized: "Up to date")
        case .offline?: return String(localized: "Offline")
        case .signedOut?: return String(localized: "Signed out")
        case .failed?: return String(localized: "Failed, tap to retry")
        case .skipped?, nil: return String(localized: "Waiting")
        }
    }
}
