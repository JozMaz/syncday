import SyncdayCore
import SyncdayData
import SwiftUI

extension Binding where Value == UserSettings {
    /// Changes show at once and save in the background; the live query then
    /// hands back the same values from the store.
    func saving(to repository: SettingsRepository) -> Binding<UserSettings> {
        Binding {
            wrappedValue
        } set: { next in
            wrappedValue = next
            Task { try? await repository.update { $0 = next } }
        }
    }
}
