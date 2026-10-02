import DayoCore
import SwiftUI

struct ActivityEditorScreen: View {
    let activityId: Id?
    var onCreated: ((Id) -> Void)?

    var body: some View {
        ContentUnavailableView("Coming soon", systemImage: "hammer")
    }
}
