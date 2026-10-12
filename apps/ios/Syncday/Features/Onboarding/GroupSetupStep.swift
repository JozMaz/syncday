import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// Naming the first group for a family, business or club, with a couple of
/// optional invitations.
struct GroupSetupStep: View {
    /// Free groups hold three people: the owner and two more.
    static let inviteSlots = 2

    @Environment(\.theme) private var theme
    @State private var name = ""
    @State private var emails = Array(repeating: "", count: inviteSlots)
    @State private var practice: Bool
    @SwiftUI.FocusState private var isNameFocused: Bool
    let type: AccountType
    let isBusy: Bool
    let error: String?
    let onCreate: (GroupSetup) -> Void
    let onSkip: () -> Void

    init(
        type: AccountType, isBusy: Bool, error: String?, onCreate: @escaping (GroupSetup) -> Void,
        onSkip: @escaping () -> Void
    ) {
        self.type = type
        self.isBusy = isBusy
        self.error = error
        self.onCreate = onCreate
        self.onSkip = onSkip
        _practice = State(initialValue: type == .group)
    }

    private var trimmedName: String { name.trimmingCharacters(in: .whitespacesAndNewlines) }

    var body: some View {
        OnboardingFrame {
            OnboardingHero(
                symbol: type.profile.symbol, color: type.profile.color, title: "Name your \(type.copy.noun)",
                message: "Everyone you invite sees its events next to their own."
            )
            OnboardingCard {
                TextField("Name", text: $name, prompt: type.copy.groupPlaceholder.map { Text($0).foregroundStyle(theme.textTertiary) })
                    .characterLimit(TextLimit.groupName, of: $name)
                    .textInputAutocapitalization(.words)
                    .submitLabel(.done)
                    .focused($isNameFocused)
            }
            if type == .group {
                OnboardingCard {
                    Toggle("Add practice every Tue and Thu at 18:00", isOn: $practice)
                }
            }
            InviteFields(emails: $emails)
            FormError(message: error)
        } footer: {
            FilledButton("Create and continue", isBusy: isBusy, action: create)
                .disabled(trimmedName.isEmpty)
                .environment(\.theme, theme.accented(type.profile.color))
            TextLink("Skip for now", emphasis: .quiet, action: onSkip)
                .disabled(isBusy)
        }
        .tint(Color(theme.ramp(type.profile.color).base))
        .animation(.snappy, value: error)
        .onAppear { isNameFocused = true }
    }

    private func create() {
        let valid = emails.map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }.filter(isEmail)
        onCreate(GroupSetup(name: trimmedName, policy: type.defaultEventPolicy, emails: valid, practice: type == .group && practice))
    }
}
