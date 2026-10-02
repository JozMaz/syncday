import DayoCore
import SwiftUI

/// A time-of-day picker over minutes of the day.
struct MinutePicker: View {
    let title: LocalizedStringKey
    let minutes: Minutes
    let onChange: (Minutes) -> Void

    var body: some View {
        DatePicker(title, selection: Binding(get: { date }, set: { onChange(Self.minutes(of: $0)) }), displayedComponents: .hourAndMinute)
    }

    private var date: Date {
        Calendar.current.date(bySettingHour: minutes / 60, minute: minutes % 60, second: 0, of: .now) ?? .now
    }

    private static func minutes(of date: Date) -> Minutes {
        let parts = Calendar.current.dateComponents([.hour, .minute], from: date)
        return (parts.hour ?? 0) * 60 + (parts.minute ?? 0)
    }
}
