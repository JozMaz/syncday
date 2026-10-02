import DayoCore
import DayoUI
import SwiftUI

/// The three things people come to a group for, as round buttons like a contact card's.
struct GroupActions: View {
    @Environment(Router.self) private var router
    @Environment(\.theme) private var theme
    let group: ScheduleGroup
    let canInvite: Bool
    let canPlan: Bool
    let onInvite: (String) -> Void
    @State private var asking = false
    @State private var email = ""

    var body: some View {
        let ramp = theme.ramp(groupColour(group))
        let pro = group.ownerPlan == .pro
        HStack(spacing: Spacing.sm) {
            if canInvite {
                action("person.badge.plus", "Invite", ramp) { asking = true }
            }
            if canPlan {
                action("calendar.badge.plus", "Plan", ramp) {
                    router.present(.newEvent(NewEventSeed(date: today(in: .current), groupId: group.id)))
                }
            }
            action("person.3.sequence.fill", "Who is free", ramp, locked: !pro) {
                router.present(pro ? .team(group.id) : .paywall(.largeGroups))
            }
        }
        .padding(.top, Spacing.md)
        .alert("Invite", isPresented: $asking) {
            TextField("name@example.com", text: $email)
                .keyboardType(.emailAddress)
                .textContentType(.emailAddress)
                .textInputAutocapitalization(.never)
                .autocorrectionDisabled()
            Button("Cancel", role: .cancel) { email = "" }
            Button("Invite") {
                let address = email.trimmingCharacters(in: .whitespacesAndNewlines)
                email = ""
                if !address.isEmpty { onInvite(address) }
            }
        } message: {
            Text("Their email address. You will get a link to send them for \(group.name).")
        }
    }

    /// Pro sits on the icon as a small crown rather than as a badge beside the
    /// label: three tiles share a phone's width, and a badge there runs past the tile's edge.
    private func action(
        _ symbol: String, _ title: LocalizedStringResource, _ ramp: Ramp, locked: Bool = false, perform: @escaping () -> Void
    ) -> some View {
        Button(action: perform) {
            CircleTile(symbol: symbol, ramp: ramp, title: title) {
                if locked { TileMark(symbol: "crown.fill", fill: theme.accent, tint: theme.onAccent) }
            } below: {
                EmptyView()
            }
        }
        .buttonStyle(.pressable(feedback: .impact(weight: .light)))
        .accessibilityLabel(Text(title))
    }
}
