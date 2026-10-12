import SyncdayCore
import SyncdayUI
import SwiftUI

struct ProfileColourSection: View {
    let colour: ColorKey
    let change: (ColorKey) -> Void

    var body: some View {
        Section {
            ColorSwatches(Binding { colour } set: { change($0) })
                .padding(.vertical, Spacing.xs)
        } header: {
            Text("Colour")
        } footer: {
            Text("Used behind your initials wherever you have no picture.")
        }
        .themedRows()
    }
}
