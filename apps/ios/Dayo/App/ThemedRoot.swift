import DayoCore
import DayoData
import DayoUI
import SwiftUI

/// Resolves the theme from the person's settings and plan, and applies their
/// light/dark choice to the whole window, sheets and system controls included.
struct ThemedRoot<Content: View>: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Session.self) private var session
    @Environment(\.colorScheme) private var systemScheme
    @State private var settings = SettingsRepository.fallback
    @ViewBuilder var content: Content

    private var scheme: Scheme {
        switch settings.themeMode {
        case .light: .light
        case .dark: .dark
        case .system: systemScheme == .dark ? .dark : .light
        }
    }

    private var theme: Theme {
        Theme(settings: settings, plan: session.account?.plan ?? .free, scheme: scheme)
    }

    var body: some View {
        content
            .environment(\.theme, theme)
            .tint(theme.accent)
            .preferredColorScheme(settings.themeMode == .system ? nil : (scheme == .dark ? .dark : .light))
            .task(id: session.account?.id) {
                do {
                    for try await next in environment.database.values(SettingsRepository.fetch) { settings = next }
                } catch {}
            }
    }
}
