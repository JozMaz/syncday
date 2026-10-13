import SwiftUI

/// Which of the iPhone's calendars show in Today.
struct CalendarChoiceScreen: View {
    @Environment(CalendarFeed.self) private var feed

    var body: some View {
        Form {
            if feed.choices.isEmpty {
                Text("There are no calendars on this iPhone yet.").themedRows()
            }
            CalendarChoices()
        }
        .themedForm()
        .navigationTitle("Calendars")
        .navigationBarTitleDisplayMode(.inline)
    }
}
