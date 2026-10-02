import SwiftUI

/// A whole number typed on the number pad; an empty field reads as zero.
struct NumberRow: View {
    let label: LocalizedStringKey
    @Binding var value: Int

    var body: some View {
        LabeledContent(label) {
            TextField("0", text: digits)
                .keyboardType(.numberPad)
                .multilineTextAlignment(.trailing)
                .monospacedDigit()
                .frame(minWidth: 80)
        }
    }

    private var digits: Binding<String> {
        Binding(
            get: { value > 0 ? String(value) : "" },
            set: { value = Int($0.filter(\.isWholeNumber).prefix(9)) ?? 0 }
        )
    }
}
