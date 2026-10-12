import SyncdayCore
import SyncdayUI
import SwiftUI

struct ProfileNameSection: View {
    private enum Field { case first, last }

    @Environment(\.theme) private var theme
    @SwiftUI.FocusState private var focus: Field?
    @Binding var name: ProfileInput
    @Binding var errors: ProfileErrors
    let submit: () -> Void

    var body: some View {
        Section {
            field("First name", text: $name.firstName, error: errors[.firstName], field: .first, content: .givenName)
                .submitLabel(.next)
                .onSubmit { focus = .last }
            field("Last name", text: $name.lastName, error: errors[.lastName], field: .last, content: .familyName)
                .submitLabel(.go)
                .onSubmit(submit)
        }
        .themedRows()
        .onChange(of: name.firstName) { errors[.firstName] = nil }
        .onChange(of: name.lastName) { errors[.lastName] = nil }
    }

    private func field(
        _ title: LocalizedStringKey, text: Binding<String>, error: String?, field: Field, content: UITextContentType
    ) -> some View {
        VStack(alignment: .leading, spacing: Spacing.xs) {
            LabeledContent(title) {
                TextField(title, text: text)
                    .characterLimit(TextLimit.name, of: text)
                    .multilineTextAlignment(.trailing)
                    .textContentType(content)
                    .textInputAutocapitalization(.words)
                    .focused($focus, equals: field)
            }
            if let error {
                Text(error).textVariant(.caption).foregroundStyle(theme.danger)
            }
        }
    }
}
