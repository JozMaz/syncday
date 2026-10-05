import SyncdayCore
import SwiftUI

struct PeriodPicker: View {
    @Binding var period: InsightsPeriod

    var body: some View {
        Section {
            Picker("Period", selection: $period) {
                ForEach(InsightsPeriod.allCases, id: \.self) { period in
                    Text(title(of: period)).tag(period)
                }
            }
            .pickerStyle(.segmented)
            .labelsHidden()
            .sensoryFeedback(.selection, trigger: period)
        }
        .listRowBackground(Color.clear)
        .listRowInsets(EdgeInsets())
    }

    private func title(of period: InsightsPeriod) -> LocalizedStringKey {
        switch period {
        case .day: "Day"
        case .week: "Week"
        case .month: "Month"
        }
    }
}
