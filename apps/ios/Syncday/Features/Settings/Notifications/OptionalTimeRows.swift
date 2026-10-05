import SyncdayCore
import SwiftUI

/// A switch for something that happens at a time of day, and the time once it
/// is on. Off is stored as no time at all.
struct OptionalTimeRows: View {
    let title: LocalizedStringKey
    @Binding var minute: Minutes?
    let defaultMinute: Minutes
    var turnedOn: () -> Void = {}

    var body: some View {
        Toggle(title, isOn: Binding {
            minute != nil
        } set: { isOn in
            withAnimation { minute = isOn ? defaultMinute : nil }
            if isOn { turnedOn() }
        })
        if let current = minute {
            TimeOfDayPicker(title: "At", minute: Binding { current } set: { minute = $0 })
        }
    }
}
