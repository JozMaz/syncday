import SyncdayCore
import SyncdayUI
import SwiftUI

/// A profile picture made from a Memoji sticker or an emoji on a colour.
struct MemojiAvatarSheet: View {
    private static let previewSize: CGFloat = 168

    @Environment(\.dismiss) private var dismiss
    @Environment(\.theme) private var theme
    @State private var glyph: AvatarGlyph?
    @State private var background: ColorKey
    @State private var focusRequest = 0
    let onUse: (Data) -> Void

    init(colour: ColorKey, onUse: @escaping (Data) -> Void) {
        _background = State(initialValue: colour)
        self.onUse = onUse
    }

    /// The light pastel the picture is drawn on, the same in either scheme.
    private var fill: Color { Color(background.ramp(.light).border) }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: Spacing.xl) {
                    preview
                        .onTapGesture { focusRequest += 1 }
                        .accessibilityAddTraits(.isButton)
                        .accessibilityLabel("Show the emoji keyboard")
                    Text(glyph == nil ? "Pick a Memoji sticker or an emoji from the keyboard." : "Pick another one to change it.")
                        .textVariant(.body)
                        .foregroundStyle(theme.textSecondary)
                        .multilineTextAlignment(.center)
                    ColorSwatches($background, options: ColorKey.accents)
                    Text("Memoji stickers show up in the emoji keyboard once you've made a Memoji in Messages.")
                        .textVariant(.caption)
                        .foregroundStyle(theme.textTertiary)
                        .multilineTextAlignment(.center)
                }
                .padding(.horizontal, Spacing.xl)
                .padding(.vertical, Spacing.xxl)
            }
            .background(alignment: .top) {
                EmojiKeyboardField(focusRequest: focusRequest) { glyph = $0 }
                    .frame(width: 1, height: 1)
                    .opacity(0.01)
                    .accessibilityHidden(true)
            }
            .background(theme.bg)
            .navigationTitle("Memoji or emoji")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel", systemImage: "xmark") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Use", systemImage: "checkmark", action: use).disabled(glyph == nil)
                }
            }
            .sensoryFeedback(.selection, trigger: glyph)
            .animation(.snappy, value: glyph)
        }
    }

    private var preview: some View {
        Circle()
            .fill(fill)
            .frame(width: Self.previewSize, height: Self.previewSize)
            .overlay { content }
            .clipShape(.circle)
    }

    @ViewBuilder
    private var content: some View {
        switch glyph {
        case .sticker(let data):
            if let image = UIImage(data: data) {
                Image(uiImage: image).resizable().scaledToFit().padding(Self.previewSize * 0.08)
            }
        case .emoji(let emoji):
            Text(emoji).font(.system(size: Self.previewSize * 0.58))
        case nil:
            Image(systemName: "face.smiling")
                .font(.system(size: Self.previewSize * 0.4, weight: .light))
                .foregroundStyle(Color(background.ramp(.light).text))
        }
    }

    private func use() {
        guard let jpeg = glyph?.jpeg(on: UIColor(fill)) else { return }
        onUse(jpeg)
        dismiss()
    }
}
