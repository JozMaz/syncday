import DayoCore
import DayoData
import SwiftUI

/// Everything reached from Settings is pushed, not presented: a settings tree
/// is something you walk into and back out of.
struct SettingsScreen: View {
    @Environment(AppEnvironment.self) private var environment
    @State private var settings = SettingsRepository.fallback

    var body: some View {
        let saved = $settings.saving(to: SettingsRepository(environment.database))
        NavigationStack {
            Form {
                ProfileSection()
                AccountTypeRow()
                SubscriptionSection()
                GroupsSection()
                AppearanceSection(settings: saved)
                AccentSection(scheme: .light, settings: saved)
                AccentSection(scheme: .dark, settings: saved)
                DigestSection(settings: saved)
                QuietHoursSection(settings: saved)
                AccountSection()
                #if DEBUG
                DeveloperSection()
                #endif
            }
            .demoGroupPush()
            .themedForm()
            .navigationTitle("Settings")
            .groupDestinations()
        }
        .live($settings, SettingsRepository.fetch)
    }
}
