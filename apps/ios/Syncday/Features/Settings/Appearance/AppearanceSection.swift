import SyncdayCore
import SyncdayUI
import SwiftUI

/// Light or dark, the theme, and the accent: one place for how the app looks.
struct AppearanceSection: View {
    @Environment(Entitlements.self) private var entitlements
    @Environment(\.theme) private var theme
    @Binding var settings: UserSettings

    var body: some View {
        Section {
            Picker("Mode", selection: $settings.themeMode) {
                Text("System").tag(ThemeMode.system)
                Text("Light").tag(ThemeMode.light)
                Text("Dark").tag(ThemeMode.dark)
            }
            .pickerStyle(.segmented)
            .labelsHidden()
            .sensoryFeedback(.selection, trigger: settings.themeMode)
            .padding(.vertical, Spacing.xs)
            labelled("Theme") { ThemePicker(settings: $settings) }
            labelled("Accent colour") { AccentPicker(settings: $settings) }
            if entitlements.can(.appIcons) {
                NavigationLink("App icon") { AppIconScreen() }
            } else {
                LockedRow(feature: .appIcons, label: "App icon")
            }
        } header: {
            Text("Appearance")
        } footer: {
            if !entitlements.isPro { Text("More themes and accent colours come with Pro.") }
        }
        .themedRows()
    }

    private func labelled(_ title: LocalizedStringKey, @ViewBuilder content: () -> some View) -> some View {
        VStack(alignment: .leading, spacing: Spacing.sm) {
            Text(title).textVariant(.callout).foregroundStyle(theme.textSecondary)
            content()
        }
        .padding(.vertical, Spacing.xs)
    }
}
