import SwiftUI

/// A labelled text input with its validation message underneath.
public struct LabeledField: View {
    @Environment(\.theme) private var theme
    private let label: LocalizedStringKey
    @Binding private var text: String
    private let error: String?
    private let secure: Bool
    private let prompt: Text?

    public init(
        _ label: LocalizedStringKey, text: Binding<String>, error: String? = nil, secure: Bool = false,
        prompt: Text? = nil
    ) {
        self.label = label
        self._text = text
        self.error = error
        self.secure = secure
        self.prompt = prompt
    }

    public var body: some View {
        VStack(alignment: .leading, spacing: Spacing.xs) {
            Text(label).textVariant(.caption).foregroundStyle(theme.textSecondary)
            Group {
                let prompt = (prompt ?? Text(verbatim: "")).foregroundStyle(theme.textTertiary)
                if secure {
                    SecureField(label, text: $text, prompt: prompt)
                } else {
                    TextField(label, text: $text, prompt: prompt)
                }
            }
            .textVariant(.body)
            .padding(.horizontal, Spacing.md)
            .frame(minHeight: 48)
            .background(theme.surface, in: .rect(cornerRadius: Radius.md))
            .overlay {
                RoundedRectangle(cornerRadius: Radius.md)
                    .strokeBorder(error == nil ? theme.separator : theme.danger, lineWidth: 1)
            }
            if let error {
                Text(error).textVariant(.caption).foregroundStyle(theme.danger)
            }
        }
    }
}
