import SyncdayCore
import SyncdayData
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
                SubscriptionSection()
                GroupsSection()
                CalendarSection()
                HealthStepsField(footer: "Syncday reads your step count from Apple Health to fill in goals counted in steps, and never writes to Health. If steps stay at 0, open Health, tap your picture, then Apps → Syncday, and allow Steps.")
                AppearanceSection(settings: saved).id("middle")
                DigestSection(settings: saved)
                QuietHoursSection(settings: saved)
                AboutRow().id("end")
                #if DEBUG
                DeveloperSection()
                #endif
            }
            .demoGroupPush()
            .demoProfilePush()
            .demoScroll()
            .themedForm()
            .navigationTitle("Settings")
            .groupDestinations()
        }
        .live($settings, SettingsRepository.fetch)
    }
}
