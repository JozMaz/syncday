import SyncdayCore
import SwiftUI

/// "Did you mean …?" under an address whose domain looks like a slip of a
/// common provider's; tapping it puts the suggestion in.
struct EmailSuggestionLink: View {
    @Binding var email: String

    var body: some View {
        if let suggestion = suggestedEmail(email) {
            TextLink("Did you mean \(suggestion)?") { email = suggestion }
                .frame(maxWidth: .infinity, alignment: .leading)
                .transition(.opacity)
        }
    }
}
