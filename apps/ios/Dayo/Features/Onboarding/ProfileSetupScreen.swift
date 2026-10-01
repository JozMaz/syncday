import DayoCore
import DayoData
import DayoUI
import SwiftUI

/// The name and look others see next to what you share. Apple fills the name in
/// on the person's behalf when it can.
struct ProfileSetupScreen: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Session.self) private var session
    @Environment(\.theme) private var theme
    @State private var firstName = ""
    @State private var lastName = ""
    @State private var errors: [ProfileField: String] = [:]
    @State private var message: String?
    @State private var isBusy = false

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Spacing.xl) {
                VStack(alignment: .leading, spacing: Spacing.sm) {
                    Text("What should we call you?").textVariant(.display)
                    Text("Your name shows next to what you add to a group.")
                        .textVariant(.body)
                        .foregroundStyle(theme.textSecondary)
                }
                LabeledField("First name", text: $firstName, error: errors[.firstName])
                    .textContentType(.givenName)
                LabeledField("Last name", text: $lastName, error: errors[.lastName])
                    .textContentType(.familyName)
                if let message {
                    Text(message).textVariant(.caption).foregroundStyle(theme.danger)
                }
                FilledButton("Continue", isBusy: isBusy) { Task { await save() } }
            }
            .padding(.horizontal, Spacing.gutter)
            .padding(.vertical, Spacing.xxl)
        }
        .background(theme.bg)
        .onAppear {
            firstName = session.account?.firstName ?? ""
            lastName = session.account?.lastName ?? ""
        }
    }

    private func save() async {
        errors = validateProfile(ProfileInput(firstName: firstName, lastName: lastName))
        guard errors.isEmpty else { return }
        isBusy = true
        defer { isBusy = false }
        do {
            let account = try await environment.accountEndpoints.updateProfile(ProfilePatch(
                firstName: .set(firstName.trimmingCharacters(in: .whitespacesAndNewlines)),
                lastName: .set(lastName.trimmingCharacters(in: .whitespacesAndNewlines)),
                onboarded: true
            ))
            session.adopt(account)
        } catch {
            message = error.userMessage
        }
    }
}
