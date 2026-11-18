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
    /// The colour just picked, shown at once while it saves; nil once the account has it.
    @State private var pickedColour: ColorKey?
    @State private var colourSave: Task<Void, Never>?

    var body: some View {
        if let account = session.account {
            Form {
                Section {
                    VStack(spacing: Spacing.sm) {
                        AvatarPicker(
                            initials: initials(account.profile), colour: shownColour(account),
                            imageURL: avatarURL(account.avatarUrl), hint: "Tap to choose a picture"
                        )
                        Text(displayName(account.profile)).textVariant(.headline).foregroundStyle(theme.text)
                    }
                    .frame(maxWidth: .infinity)
                }
                .listRowBackground(Color.clear)
                ProfileNameSection(name: $name, errors: $errors, submit: save)
                ProfileColourSection(colour: shownColour(account), change: pickColour)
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

    private func shownColour(_ account: Account) -> ColorKey {
        pickedColour ?? profileColour(account.profile)
    }

    /// Shown at once and saved behind the scenes, so the screen never waits on
    /// the network; quick taps through the swatches save only the last one.
    private func pickColour(_ colour: ColorKey) {
        pickedColour = colour
        colourSave?.cancel()
        colourSave = Task {
            try? await Task.sleep(for: .milliseconds(400))
            guard !Task.isCancelled else { return }
            do {
                session.adopt(try await environment.accountEndpoints.updateProfile(ProfilePatch(color: colour)))
                if pickedColour == colour { pickedColour = nil }
            } catch {
                guard !Task.isCancelled else { return }
                pickedColour = nil
                message = .error(error.userMessage)
            }
        }
    }

    private func hasChanges(_ account: Account) -> Bool {
        name.firstName.trimmed != (account.firstName ?? "") || name.lastName.trimmed != (account.lastName ?? "")
    }

    private func save() {
        errors = validateProfile(name, namesRequired: session.account?.signsInWithApple != true)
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
