import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// Pick people and a length; the free stretches they share come up as tappable times.
struct FindTime: View {
    static let lengths = [30, 60, 90]
    static let shownSlots = 6

    @Environment(Directory.self) private var directory
    @Environment(Router.self) private var router
    @Environment(\.theme) private var theme
    let groupId: Id
    let date: LocalDate
    let members: [MemberAvailability]
    @State private var picked: Set<Id>
    @State private var length = 60

    init(groupId: Id, date: LocalDate, members: [MemberAvailability]) {
        self.groupId = groupId
        self.date = date
        self.members = members
        _picked = State(initialValue: Set(members.map(\.userId)))
    }

    var body: some View {
        Section {
            VStack(alignment: .leading, spacing: Spacing.sm) {
                Text("Who").textVariant(.caption).foregroundStyle(theme.textSecondary)
                people
            }
            VStack(alignment: .leading, spacing: Spacing.sm) {
                Text("How long").textVariant(.caption).foregroundStyle(theme.textSecondary)
                Picker("How long", selection: $length) {
                    ForEach(Self.lengths, id: \.self) { Text("\($0) min").tag($0) }
                }
                .pickerStyle(.segmented)
                .labelsHidden()
                .sensoryFeedback(.selection, trigger: length)
            }
            slotList
        } header: {
            Text("Find a time")
        } footer: {
            Text("Times when everyone you picked is free, within working hours. Tap one to plan it.")
        }
        .themedRows()
    }

    private var people: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: Spacing.sm) {
                ForEach(members, id: \.userId) { member in
                    let on = picked.contains(member.userId)
                    Button { toggle(member.userId) } label: {
                        Text(directory.name(of: member.userId))
                            .textVariant(.callout)
                            .foregroundStyle(on ? theme.onAccent : theme.text)
                            .padding(.horizontal, Spacing.md)
                            .padding(.vertical, 6)
                            .background(on ? theme.accent : theme.surfaceSunken, in: .capsule)
                    }
                    .buttonStyle(.pressable)
                    .accessibilityAddTraits(on ? .isSelected : [])
                }
            }
        }
        .sensoryFeedback(.selection, trigger: picked)
    }

    private var slotList: some View {
        let slots = self.slots
        return VStack(alignment: .leading, spacing: Spacing.sm) {
            if slots.isEmpty {
                Text("No shared free time that long on this day.").textVariant(.callout).foregroundStyle(theme.textSecondary)
            }
            ForEach(slots, id: \.startMinute) { slot in
                Button { plan(slot) } label: {
                    Text(formatRange(slot.startMinute, min(slot.endMinute, slot.startMinute + length)))
                        .textVariant(.headline)
                        .monospacedDigit()
                        .foregroundStyle(theme.accentText)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(Spacing.md)
                        .background(theme.accentSoft, in: .rect(cornerRadius: Radius.md))
                }
                .buttonStyle(.pressable(feedback: .impact(weight: .light)))
            }
        }
        .animation(.snappy, value: slots)
    }

    /// Within the group's working hours when it keeps them, and never in the past.
    private var slots: [Gap] {
        var options = SlotOptions(minMinutes: length)
        let group = directory.group(groupId)?.group
        if let from = group?.workFrom, let to = group?.workTo {
            options.dayStart = from
            options.dayEnd = to
        }
        if date == today(in: .current) { options.notBefore = Self.nextQuarter(after: minuteOfDay(in: .current)) }
        let busy = members.filter { picked.contains($0.userId) }.map { $0.busy as [any TimeSpan] }
        return Array(commonFreeSlots(busy, options).prefix(Self.shownSlots))
    }

    /// Today's first slot starts on a round time, not at this very minute.
    private static func nextQuarter(after minute: Minutes) -> Minutes {
        (minute + 14) / 15 * 15
    }

    private func toggle(_ userId: Id) {
        if picked.contains(userId) { picked.remove(userId) } else { picked.insert(userId) }
    }

    private func plan(_ slot: Gap) {
        router.present(.newEvent(NewEventSeed(date: date, startMinute: slot.startMinute, groupId: groupId)))
    }
}
