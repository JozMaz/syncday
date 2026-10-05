import SyncdayCore
import SyncdayUI
import SwiftUI

struct AppearanceSection: View {
    @Environment(\.theme) private var theme
    @Binding var settings: UserSettings

    var body: some View {
        Section("Appearance") {
            VStack(alignment: .leading, spacing: Spacing.sm) {
                Text("Theme").textVariant(.callout).foregroundStyle(theme.textSecondary)
                Picker("Theme", selection: $settings.themeMode) {
                    Text("System").tag(ThemeMode.system)
                    Text("Light").tag(ThemeMode.light)
                    Text("Dark").tag(ThemeMode.dark)
                }
                .pickerStyle(.segmented)
                .labelsHidden()
                .sensoryFeedback(.selection, trigger: settings.themeMode)
            }
            .padding(.vertical, Spacing.xs)
            VStack(alignment: .leading, spacing: Spacing.sm) {
                Text("Look").textVariant(.callout).foregroundStyle(theme.textSecondary)
                ThemePicker(settings: $settings)
            }
            .padding(.vertical, Spacing.xs)
        }
        .themedRows()
    }
}
