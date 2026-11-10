import SwiftUI

/// Events from the iPhone's calendars in Today: off unless turned on, and the
/// calendars that show are chosen one by one.
struct CalendarSection: View {
    @Environment(CalendarFeed.self) private var feed
    @State private var blocked: SystemPermission?

    var body: some View {
        Section {
            Toggle("Show calendar events", isOn: Binding { feed.isOn } set: { next in
                if next {
                    Task { if await feed.turnOn() == .blocked { blocked = .calendars } }
                } else {
                    feed.turnOff()
                }
            })
            .accessibilityIdentifier("calendar-toggle")
            if feed.isOn {
                PermissionNote(permission: .calendars)
                if feed.isShowing {
                    NavigationLink {
                        CalendarChoiceScreen()
                    } label: {
                        LabeledContent("Calendars", value: "\(feed.shownCount) of \(feed.choices.count)")
                    }
                }
            }
        } header: {
            Text("Calendar")
        } footer: {
            Text("Events from the calendars you choose show in Today beside your plans, all-day ones such as birthdays at the top. They stay on this iPhone and are never shared with your groups.")
        }
        .themedRows()
        .animation(.snappy, value: feed.isOn)
        .permissionAlert($blocked)
    }
}
