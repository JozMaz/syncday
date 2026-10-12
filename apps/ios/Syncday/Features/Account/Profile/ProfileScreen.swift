import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

struct ProfileScreen: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Session.self) private var session
    @Environment(\.theme) private var theme
    @State private var name = ProfileInput(firstName: "", lastName: "")
    @State private var errors: ProfileErrors = [:]
    @State private var message: ProfileMessage?
    @State private var isBusy = false
    @State private var saves = 0

    var body: some View {
        if let account = session.account {
            Form {
                Section {
                    VStack(spacing: Spacing.sm) {
                        AvatarPicker(account: account, hint: "Tap to choose a picture")
                        Text(displayName(account.profile)).textVariant(.headline).foregroundStyle(theme.text)
                    }
                    .frame(maxWidth: .infinity)
                }
                .listRowBackground(Color.clear)
                ProfileNameSection(name: $name, errors: $errors, submit: save)
                ProfileColourSection(account: account, isBusy: isBusy) { color in
                    Task { await send(ProfilePatch(color: color)) }
                }
                ProfileDetailsSection(account: account, isBusy: isBusy) { Task { await confirmAddress() } }
                if let message {
                    Section {
                        Text(message.text)
                            .textVariant(.caption)
                            .foregroundStyle(message.isError ? theme.danger : theme.textSecondary)
                    }
                    .listRowBackground(Color.clear)
                }
                AccountTypeRow()
                AccountSection().id("end")
            }
            .themedForm()
            .demoScroll()
            .navigationTitle("Profile")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    if isBusy {
                        ProgressView()
                    } else {
                        Button("Save", action: save).disabled(!hasChanges(account))
                    }
                }
            }
            .sensoryFeedback(.success, trigger: saves)
            .animation(.default, value: message)
            // The picker and the colour write straight to the account, so the
            // fields follow whatever comes back rather than holding a stale copy.
            .onChange(of: [account.firstName, account.lastName], initial: true) {
                name = ProfileInput(firstName: account.firstName ?? "", lastName: account.lastName ?? "")
            }
        }
    }

    private func hasChanges(_ account: Account) -> Bool {
        name.firstName.trimmed != (account.firstName ?? "") || name.lastName.trimmed != (account.lastName ?? "")
    }

    private func save() {
        errors = validateProfile(name)
        guard errors.isEmpty, let account = session.account, hasChanges(account) else { return }
        Task {
            if await send(ProfilePatch(firstName: .set(name.firstName.trimmed), lastName: .set(name.lastName.trimmed))) {
                saves += 1
            }
        }
    }

    @discardableResult
    private func send(_ patch: ProfilePatch) async -> Bool {
        isBusy = true
        message = nil
        defer { isBusy = false }
        do {
            session.adopt(try await environment.accountEndpoints.updateProfile(patch))
            return true
        } catch {
            message = .error(error.userMessage)
            return false
        }
    }

    private func confirmAddress() async {
        isBusy = true
        message = nil
        defer { isBusy = false }
        do {
            // Without a mail provider the request succeeds and nothing arrives,
            // which would otherwise look like the link simply never came.
            message = try await environment.accountEndpoints.resendVerification()
                ? .notice(String(localized: "Check your inbox for the confirmation link."))
                : .error(String(localized: "The email couldn't be sent right now. Try again later."))
        } catch {
            message = .error(error.userMessage)
        }
    }
}

private extension String {
    var trimmed: String { trimmingCharacters(in: .whitespacesAndNewlines) }
}
