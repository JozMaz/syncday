import SyncdayCore
import SwiftUI

/// The one switch that governs both the note and the checklist. Keeping them on
/// a single scope means a day can never end up with its own list under a shared
/// note, which reads as a bug rather than a feature.
struct DetailScopePicker: View {
    @Binding var scope: DetailScope
    /// The day a "this day only" note would belong to, e.g. "August 25".
    let dateLabel: String

    var body: some View {
        Section {
            Picker("Notes & checklist apply to", selection: $scope) {
                Text("Every repeat").tag(DetailScope.series)
                Text("This day only").tag(DetailScope.day)
            }
            .pickerStyle(.segmented)
            .labelsHidden()
        } header: {
            Text("Notes & checklist apply to")
        } footer: {
            switch scope {
            case .series:
                Text("One note and one checklist for the whole series. Items are ticked off again on each repeat.")
            case .day:
                Text("Kept for \(dateLabel) alone. Every other repeat starts blank.")
            }
        }
        .themedRows()
        .sensoryFeedback(.selection, trigger: scope)
    }
}
