import DayoCore
import DayoData
import DayoUI
import SwiftUI

/// The way into who is free when, the viewer's own busy sharing, and the
/// owner's working hours for the group.
struct TeamSection: View {
    static let defaultHours = (from: 9 * 60, to: 17 * 60)

    @Environment(Directory.self) private var directory
    @Environment(Router.self) private var router
    @Environment(\.theme) private var theme
    let group: ScheduleGroup
    let isOwner: Bool
    let model: GroupDetailModel
    /// What was just switched, shown until the server's answer reaches the mirror.
    @State private var shareBusy: Bool?
    @State private var keepsHours: Bool?

    var body: some View {
        let me = directory.members(of: group.id).first { $0.userId == directory.viewerId }
        let hours = keepsHours ?? (group.workFrom != nil && group.workTo != nil)
        Section {
            DisclosureRow(label: String(localized: "Team availability"), action: { router.present(.team(group.id)) }) {
                if group.ownerPlan == .pro {
                    Image(systemName: "person.3.sequence.fill")
                        .font(.system(size: 15))
                        .foregroundStyle(theme.accent)
                        .symbolEffect(.bounce, options: .nonRepeating)
                } else {
                    ProBadge()
                }
            }
            Toggle("Share when I am busy", isOn: Binding(get: { shareBusy ?? me?.shareBusy ?? false }, set: { setShareBusy($0) }))
            if isOwner {
                Toggle("Working hours", isOn: Binding(get: { hours }, set: { setKeepsHours($0) }))
                if hours {
                    TimeOfDayPicker(title: "From", minute: Binding(get: { group.workFrom ?? Self.defaultHours.from }, set: { from in
                        Task { await model.setWorkHours(from: .set(from), to: .unchanged) }
                    }))
                    TimeOfDayPicker(title: "Until", minute: Binding(get: { group.workTo ?? Self.defaultHours.to }, set: { to in
                        Task { await model.setWorkHours(from: .unchanged, to: .set(to)) }
                    }))
                }
            }
        } header: {
            Text("Team")
        } footer: {
            Text("The group sees that you are busy, never what you are doing.")
        }
        .themedRows()
    }

    private func setShareBusy(_ on: Bool) {
        shareBusy = on
        Task {
            await model.setShareBusy(on)
            shareBusy = nil
        }
    }

    private func setKeepsHours(_ on: Bool) {
        keepsHours = on
        Task {
            if on {
                await model.setWorkHours(from: .set(Self.defaultHours.from), to: .set(Self.defaultHours.to))
            } else {
                await model.setWorkHours(from: .clear, to: .clear)
            }
            keepsHours = nil
        }
    }
}
