import SyncdayUI
import SwiftUI

/// The large symbol over an invitation, following where it has got to.
struct InviteSymbol: View {
    enum Status { case loading, asking, joined, failed }

    @Environment(\.theme) private var theme
    let status: Status

    var body: some View {
        switch status {
        case .loading:
            ProgressView().controlSize(.large).frame(height: 64)
        case .asking:
            Image(systemName: "person.2.fill")
                .font(.system(size: 56))
                .foregroundStyle(theme.accent)
        case .joined:
            Image(systemName: "person.2.badge.plus")
                .font(.system(size: 56))
                .foregroundStyle(theme.accent)
                .symbolMotion(.bounce)
        case .failed:
            Image(systemName: "exclamationmark.triangle.fill")
                .font(.system(size: 56))
                .foregroundStyle(theme.danger)
                .symbolEffect(.wiggle, options: .nonRepeating)
        }
    }
}
