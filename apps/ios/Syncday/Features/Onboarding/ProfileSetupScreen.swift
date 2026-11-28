import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// The step after an account exists: the name and picture people in a group see.
/// Apple hands over a name, so this usually just needs confirming; an
/// address-and-password sign-up starts blank.
struct ProfileSetupScreen: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Session.self) private var session
    @Environment(\.theme) private var theme
    @State private var form = ValidatedForm<ProfileField>()
    @State private var firstName = ""
    @State private var lastName = ""
    @State private var hasLoaded = false
    @SwiftUI.FocusState private var focus: ProfileField?

    var body: some View {
        ScrollView {
            VStack(spacing: Spacing.xl) {
                VStack(spacing: Spacing.sm) {
                    Text("Nearly there").textVariant(.title).foregroundStyle(theme.text)
                    Text("This is the name and picture people in your groups see next to what you add.")
                        .textVariant(.body)
                        .foregroundStyle(theme.textSecondary)
                }
                .multilineTextAlignment(.center)
                if let account = session.account, let email = account.email, !account.emailVerified {
                    EmailSentNote(email: email)
                }
                AvatarPicker(
                    initials: initials(preview), colour: profileColour(preview),
                    imageURL: avatarURL(session.account?.avatarUrl), hint: "Tap to choose a picture"
                ) { form.message = nil }
                ProfileNameFields(
                    firstName: $firstName, lastName: $lastName, errors: form.errors, focus: $focus, onSubmit: submit
                )
                .onChange(of: firstName) { form.edited(.firstName) }
                .onChange(of: lastName) { form.edited(.lastName) }
                FormError(message: form.message)
                FilledButton("Continue", isBusy: form.isBusy, action: submit)
            }
            .padding(.horizontal, Spacing.xl)
            .padding(.vertical, Spacing.xxl)
            .animation(.snappy, value: form.errors)
            .animation(.snappy, value: form.message)
        }
        .scrollDismissesKeyboard(.interactively)
        .themedBackground()
        .iconTinted()
        .onAppear(perform: load)
    }

    /// The account as it will look once saved, so the initials follow the typing.
    private var preview: Profile {
        var profile = session.account?.profile ?? Profile(id: "", updatedAt: "")
        profile.firstName = firstName.isEmpty ? nil : firstName
        profile.lastName = lastName.isEmpty ? nil : lastName
        return profile
    }

    private func load() {
        guard !hasLoaded else { return }
        hasLoaded = true
        firstName = session.account?.firstName ?? ""
        lastName = session.account?.lastName ?? ""
    }

    private func submit() {
        focus = nil
        let input = ProfileInput(firstName: firstName, lastName: lastName)
        Task {
            let namesRequired = session.account?.signsInWithApple != true
            await form.run(validateProfile(input, namesRequired: namesRequired)) {
                let payload = toProfilePayload(input)
                session.adopt(try await environment.accountEndpoints.updateProfile(ProfilePatch(
                    firstName: .set(payload.firstName), lastName: .set(payload.lastName), onboarded: true
                )))
            }
        }
    }
}
