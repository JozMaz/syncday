import SyncdayCore
import SwiftUI

/// How much a day's goal is and what one tap adds. Water picks from glass
/// sizes; a counter takes any number. A tick a day has nothing to set.
struct HabitGoalFields: View {
    @Binding var draft: HabitDraft

    private static let waterTargets = [1500, 2000, 2500, 3000]
    private static let glassSizes = [150, 200, 250, 330, 500]
    private static let counterUnits = HabitUnit.allCases.filter { $0 != .ml }

    var body: some View {
        switch draft.kind {
        case .check:
            EmptyView()
        case .water:
            Section("Goal") {
                SegmentedRow(title: "Daily goal", selection: $draft.target, options: Self.waterTargets) { formatAmount($0, .ml) }
                SegmentedRow(title: "Glass size", selection: $draft.step, options: Self.glassSizes) { formatAmount($0, .ml) }
            }
            .themedRows()
        case .counter:
            Section("Goal") {
                SegmentedRow(title: "Unit", selection: $draft.unit, options: Self.counterUnits, label: \.title)
                NumberRow(label: "Daily goal", value: $draft.target)
                NumberRow(label: "Per tap", value: $draft.step)
            }
            .themedRows()
        }
    }
}

private extension HabitUnit {
    var title: String {
        switch self {
        case .ml: "ml"
        case .steps: String(localized: "Steps")
        case .min: String(localized: "Min")
        case .pages: String(localized: "Pages")
        case .times: String(localized: "Times")
        }
    }
}
