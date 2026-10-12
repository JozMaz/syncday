import SyncdayCore
import SyncdayUI
import SwiftUI

/// First and last name side by side, moving from one to the next on return.
struct ProfileNameFields: View {
    @Binding var firstName: String
    @Binding var lastName: String
    let errors: ProfileErrors
    var focus: SwiftUI.FocusState<ProfileField?>.Binding
    let onSubmit: () -> Void

    var body: some View {
        HStack(alignment: .top, spacing: Spacing.md) {
            LabeledField("First name", text: $firstName, error: errors[.firstName])
                .characterLimit(TextLimit.name, of: $firstName)
                .textContentType(.givenName)
                .textInputAutocapitalization(.words)
                .focused(focus, equals: .firstName)
                .submitLabel(.next)
                .onSubmit { focus.wrappedValue = .lastName }
            LabeledField("Last name", text: $lastName, error: errors[.lastName])
                .characterLimit(TextLimit.name, of: $lastName)
                .textContentType(.familyName)
                .textInputAutocapitalization(.words)
                .focused(focus, equals: .lastName)
                .submitLabel(.go)
                .onSubmit(onSubmit)
        }
    }
}
