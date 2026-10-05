import SyncdayUI
import SwiftUI

/// The message under a form when something went wrong that belongs to no single field.
struct FormError: View {
    @Environment(\.theme) private var theme
    let message: String?
    var alignment: TextAlignment = .leading

    var body: some View {
        if let message {
            Text(message)
                .textVariant(.caption)
                .foregroundStyle(theme.danger)
                .multilineTextAlignment(alignment)
                .frame(maxWidth: .infinity, alignment: alignment == .center ? .center : .leading)
                .transition(.opacity)
                .sensoryFeedback(.error, trigger: message)
        }
    }
}
