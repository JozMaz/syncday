import SyncdayCore
import SyncdayUI
import SwiftUI

/// Every activity the event can be, as tiles, with a way to make a new one first.
struct ActivityGrid: View {
    @Binding var selection: Id
    let choices: [Activity]
    let create: () -> Void

    private let columns = Array(repeating: GridItem(.flexible(), spacing: Spacing.sm), count: 5)

    var body: some View {
        LazyVGrid(columns: columns, alignment: .center, spacing: Spacing.md) {
            CreateActivityTile(action: create)
            ForEach(choices) { activity in
                ActivityTile(activity: activity, selected: activity.id == selection) { selection = activity.id }
            }
        }
        .padding(.vertical, Spacing.sm)
        // Filling an empty selection when the form opens is not a pick.
        .sensoryFeedback(.selection, trigger: selection) { old, _ in !old.isEmpty }
    }
}
