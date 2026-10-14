import SyncdayUI
import SwiftUI
import UIKit

/// Choosing the colours of the app icon on the Home Screen, a Pro feature.
/// Colours only change the preview; Save puts the icon on the Home Screen.
struct AppIconScreen: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(\.theme) private var theme
    @State private var choice = AppIconChoice(iconName: UIApplication.shared.alternateIconName)
    @State private var saved = AppIconChoice(iconName: UIApplication.shared.alternateIconName)
    @State private var isSaving = false
    @State private var failed = false

    var body: some View {
        Form {
            AppIconPreview(choice: choice, size: 128)
                .frame(maxWidth: .infinity)
                .padding(.vertical, Spacing.lg)
                .bareRow()
                .animation(.smooth, value: choice)
            Section("Background") {
                swatches(AppIconChoice.Background.allCases) { background in
                    IconSwatch(color: Color(RGB(hex: background.hex)), name: background.name, selected: choice.background == background) {
                        choice = AppIconChoice(background: background, blocks: choice.blocks)
                    }
                }
            }
            .themedRows()
            Section {
                swatches(AppIconChoice.Blocks.allCases) { blocks in
                    IconSwatch(
                        color: Color(RGB(hex: blocks.hex ?? choice.background.hex)), name: blocks.name,
                        selected: choice.blocks == blocks, matches: blocks == .match
                    ) {
                        choice = AppIconChoice(background: choice.background, blocks: blocks)
                    }
                }
            } header: {
                Text("Blocks in the D")
            } footer: {
                Text("Pick the colours, then tap Save. iOS confirms the change with a short message, and the new icon shows on the Home Screen, in the App Library and in Settings.")
            }
            .themedRows()
        }
        .themedForm()
        .navigationTitle("App icon")
        .navigationBarTitleDisplayMode(.inline)
        .sensoryFeedback(.selection, trigger: choice)
        .toolbar {
            ToolbarItem(placement: .confirmationAction) {
                Button("Save", systemImage: "checkmark", role: .confirm, action: save)
                    .disabled(choice == saved || isSaving)
                    .accessibilityIdentifier("save-app-icon")
            }
        }
        .alert("The icon couldn't be changed", isPresented: $failed) {
            Button("OK", role: .cancel) {}
        } message: {
            Text("Try again in a moment.")
        }
    }

    private func swatches<Item: Identifiable>(_ items: [Item], @ViewBuilder swatch: @escaping (Item) -> some View) -> some View {
        HStack(spacing: Spacing.sm) {
            ForEach(items) { swatch($0) }
            Spacer(minLength: 0)
        }
        .padding(.vertical, Spacing.xs)
    }

    private func save() {
        isSaving = true
        Task {
            defer { isSaving = false }
            do {
                try await UIApplication.shared.setAlternateIconName(choice.iconName)
                saved = choice
                dismiss()
            } catch {
                failed = true
            }
        }
    }
}
