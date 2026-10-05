import SwiftUI

extension Binding where Value == Bool {
    /// True while `value` holds something; dismissing clears it.
    init<Wrapped>(presenting value: Binding<Wrapped?>) {
        self.init(get: { value.wrappedValue != nil }, set: { if !$0 { value.wrappedValue = nil } })
    }
}
