import DayoCore
import DayoData
import DayoUI
import SwiftUI

/// How the person will use the app. It shapes what onboarding pitches first and
/// never locks anything away.
struct AccountTypeScreen: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Session.self) private var session
    @Environment(\.theme) private var theme
    @State private var selection = AccountType.personal
    @State private var message: String?
    @State private var isBusy = false

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Spacing.xl) {
                Text("Who is Dayo for?").textVariant(.display)
                VStack(spacing: Spacing.md) {
                    ForEach(AccountType.allCases, id: \.self) { type in
                        AccountTypeCard(type: type, isSelected: selection == type) { selection = type }
                    }
                }
                if let message {
                    Text(message).textVariant(.caption).foregroundStyle(theme.danger)
                }
                FilledButton("Continue", isBusy: isBusy) { Task { await save() } }
            }
            .padding(.horizontal, Spacing.gutter)
            .padding(.vertical, Spacing.xxl)
        }
        .background(theme.bg)
    }

    private func save() async {
        isBusy = true
        defer { isBusy = false }
        do {
            session.adopt(try await environment.accountEndpoints.updateProfile(ProfilePatch(accountType: selection)))
        } catch {
            message = error.userMessage
        }
    }
}

private struct AccountTypeCard: View {
    @Environment(\.theme) private var theme
    let type: AccountType
    let isSelected: Bool
    let select: () -> Void

    private var title: LocalizedStringKey {
        switch type {
        case .personal: "Just me"
        case .family: "My family"
        case .business: "My team at work"
        case .group: "A club or group"
        }
    }

    var body: some View {
        let ramp = theme.ramp(type.profile.color)
        Button(action: select) {
            HStack(spacing: Spacing.md) {
                Image(systemName: type.profile.symbol)
                    .font(.system(size: 18, weight: .semibold))
                    .foregroundStyle(Color(ramp.onBase))
                    .frame(width: 40, height: 40)
                    .background(Color(ramp.base), in: .circle)
                Text(title).textVariant(.headline).foregroundStyle(theme.text)
                Spacer()
                Image(systemName: isSelected ? "checkmark.circle.fill" : "circle")
                    .font(.title3)
                    .foregroundStyle(isSelected ? Color(ramp.base) : theme.textTertiary)
                    .contentTransition(.symbolEffect(.replace))
            }
            .padding(Spacing.lg)
            .background(theme.surface, in: .rect(cornerRadius: Radius.lg))
            .overlay {
                RoundedRectangle(cornerRadius: Radius.lg)
                    .strokeBorder(isSelected ? Color(ramp.base) : theme.separator, lineWidth: isSelected ? 2 : 1)
            }
        }
        .buttonStyle(.plain)
        .sensoryFeedback(.selection, trigger: isSelected)
    }
}
