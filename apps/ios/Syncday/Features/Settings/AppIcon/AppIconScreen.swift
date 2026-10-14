import SyncdayUI
import SwiftUI
import UIKit

/// Choosing the colours of the app icon on the Home Screen, a Pro feature.
struct AppIconScreen: View {
    @Environment(\.theme) private var theme
    @State private var choice = AppIconChoice(iconName: UIApplication.shared.alternateIconName)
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
                        apply(AppIconChoice(background: background, blocks: choice.blocks))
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
                        apply(AppIconChoice(background: choice.background, blocks: blocks))
                    }
                }
            } header: {
                Text("Blocks in the D")
            } footer: {
                Text("iOS confirms the change with a short message. The new icon shows on the Home Screen, in the App Library and in Settings.")
            }
            .themedRows()
        }
        .themedForm()
        .navigationTitle("App icon")
        .navigationBarTitleDisplayMode(.inline)
        .sensoryFeedback(.selection, trigger: choice)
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

    private func apply(_ next: AppIconChoice) {
        guard next != choice else { return }
        let previous = choice
        choice = next
        Task {
            do {
                try await UIApplication.shared.setAlternateIconName(next.iconName)
            } catch {
                choice = previous
                failed = true
            }
        }
    }
}
