import SyncdayCore
import SyncdayData
import SwiftUI

/// The same choice as onboarding, opened from Settings. Changing it removes nothing.
struct AccountTypeSettingScreen: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Session.self) private var session
    @Environment(\.dismiss) private var dismiss
    @State private var selection: AccountType?
    @State private var isBusy = false
    @State private var error: String?

    var body: some View {
        NavigationStack {
            AccountTypeStep(selection: choice, isBusy: isBusy, error: error) {
                Task { await save() }
            }
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button(role: .close) { dismiss() }
                }
            }
        }
        .interactiveDismissDisabled(isBusy)
    }

    private var choice: Binding<AccountType> {
        Binding { selection ?? session.account?.accountType ?? .personal } set: { selection = $0 }
    }

    private func save() async {
        let type = choice.wrappedValue
        isBusy = true
        error = nil
        defer { isBusy = false }
        do {
            session.adopt(try await environment.accountEndpoints.updateProfile(ProfilePatch(accountType: type)))
            dismiss()
        } catch {
            self.error = error.userMessage
        }
    }
}
