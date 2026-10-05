import SyncdayUI
import SwiftUI

/// A Form row with a small title over a segmented control, for a handful of
/// fixed choices such as glass sizes.
struct SegmentedRow<Value: Hashable>: View {
    @Environment(\.theme) private var theme
    let title: LocalizedStringKey
    @Binding var selection: Value
    let options: [Value]
    let label: (Value) -> String

    var body: some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            Text(title).textVariant(.caption).foregroundStyle(theme.textSecondary)
            Picker(title, selection: $selection) {
                ForEach(options, id: \.self) { option in
                    Text(label(option)).tag(option)
                }
            }
            .pickerStyle(.segmented)
            .labelsHidden()
        }
        .padding(.vertical, Spacing.xs)
    }
}
