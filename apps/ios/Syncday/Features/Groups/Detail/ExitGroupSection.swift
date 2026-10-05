import SyncdayCore
import SwiftUI

/// The owner deletes the group; everyone else can leave it.
struct ExitGroupSection: View {
    @Environment(\.dismiss) private var dismiss
    let group: ScheduleGroup
    let isOwner: Bool
    let model: GroupDetailModel
    @State private var confirming = false
    @State private var failure: String?

    var body: some View {
        Section {
            Button(isOwner ? "Delete group" : "Leave group", role: .destructive) { confirming = true }
                .disabled(model.busy)
                .confirmationDialog(title, isPresented: $confirming, titleVisibility: .visible) {
                    Button(isOwner ? "Delete" : "Leave group", role: .destructive) { Task { await exit() } }
                } message: {
                    Text(isOwner ? "Everyone loses its events. This cannot be undone." : "Its events will disappear from your schedule.")
                }
                .alert("That did not go through", isPresented: Binding(presenting: $failure)) {} message: {
                    Text(failure ?? "")
                }
                .sensoryFeedback(.warning, trigger: confirming) { _, open in open }
        }
        .themedRows()
    }

    private var title: String {
        isOwner ? String(localized: "Delete \(group.name)?") : String(localized: "Leave \(group.name)?")
    }

    private func exit() async {
        if let failure = await model.exit(deleting: isOwner) {
            self.failure = failure
        } else {
            dismiss()
        }
    }
}
