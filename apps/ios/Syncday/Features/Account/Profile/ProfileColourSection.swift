import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

struct ProfileColourSection: View {
    let account: Account
    let isBusy: Bool
    let change: (ColorKey) -> Void

    private var colour: Binding<ColorKey> {
        Binding { profileColour(account.profile) } set: { change($0) }
    }

    var body: some View {
        Section {
            ColorSwatches(colour)
                .padding(.vertical, Spacing.xs)
                .disabled(isBusy)
        } header: {
            Text("Colour")
        } footer: {
            Text("Used behind your initials wherever you have no picture.")
        }
        .themedRows()
    }
}
