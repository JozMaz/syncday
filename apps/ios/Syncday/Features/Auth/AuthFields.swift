import SyncdayUI
import SwiftUI

/// The address field every auth form starts with, set up for AutoFill.
struct EmailField: View {
    var label: LocalizedStringKey = "Email"
    @Binding var text: String
    let error: String?

    var body: some View {
        LabeledField(label, text: $text, error: error, prompt: Text(verbatim: "name@example.com"))
            .textContentType(.username)
            .keyboardType(.emailAddress)
            .textInputAutocapitalization(.never)
            .autocorrectionDisabled()
    }
}

/// A password field; `isNew` lets AutoFill suggest a strong one instead of a saved one.
struct PasswordField: View {
    let label: LocalizedStringKey
    @Binding var text: String
    let error: String?
    var isNew = false

    var body: some View {
        LabeledField(label, text: $text, error: error, secure: true)
            .textContentType(isNew ? .newPassword : .password)
    }
}
