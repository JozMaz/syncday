import SyncdayUI
import SwiftUI

/// The iPhone's calendars by account, each one shown or hidden with a tap.
struct CalendarChoices: View {
    @Environment(CalendarFeed.self) private var feed

    var body: some View {
        let accounts = accountsInOrder(feed.choices)
        ForEach(accounts, id: \.key) { account, choices in
            Section(account.isEmpty ? String(localized: "On my iPhone") : account) {
                ForEach(choices) { choice in
                    CalendarChoiceRow(choice: choice) { feed.setShown(choice.id, !choice.isShown) }
                }
            }
            .themedRows()
        }
    }
}

struct CalendarChoiceRow: View {
    @Environment(\.theme) private var theme
    let choice: CalendarFeed.Choice
    let toggle: () -> Void

    var body: some View {
        Button(action: toggle) {
            HStack(spacing: Spacing.md) {
                Circle().fill(Color(calendarHex: choice.colorHex)).frame(width: 12, height: 12)
                Text(choice.title).foregroundStyle(theme.text)
                Spacer()
                Image(systemName: choice.isShown ? "checkmark.circle.fill" : "circle")
                    .font(.title3)
                    .foregroundStyle(choice.isShown ? Color(calendarHex: choice.colorHex) : theme.textTertiary)
                    .contentTransition(.symbolEffect(.replace))
            }
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .sensoryFeedback(.selection, trigger: choice.isShown)
        .accessibilityAddTraits(choice.isShown ? .isSelected : [])
        .accessibilityIdentifier("calendar-choice-\(choice.title)")
    }
}

/// Calendars by account, in the order `CalendarFeed.choices` lists them.
func accountsInOrder(_ choices: [CalendarFeed.Choice]) -> [(key: String, value: [CalendarFeed.Choice])] {
    var order: [String] = []
    var byAccount: [String: [CalendarFeed.Choice]] = [:]
    for choice in choices {
        if byAccount[choice.account] == nil { order.append(choice.account) }
        byAccount[choice.account, default: []].append(choice)
    }
    return order.map { (key: $0, value: byAccount[$0] ?? []) }
}
