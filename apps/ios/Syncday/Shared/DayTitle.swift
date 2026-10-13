import SyncdayCore
import Foundation

extension LocalDate {
    /// "Thursday, Oct 1". Formatted for the language alone, since some regions
    /// (English in Czechia, say) would turn the month into a number.
    var dayTitle: String {
        let language = Locale(identifier: Locale.current.language.languageCode?.identifier ?? "en")
        return toInstant(self, 0, in: .current).formatted(.dateTime.weekday(.wide).month(.abbreviated).day().locale(language))
    }

    /// "Thursday", as a name for a template saved from this day.
    var weekdayName: String {
        let language = Locale(identifier: Locale.current.language.languageCode?.identifier ?? "en")
        return toInstant(self, 0, in: .current).formatted(.dateTime.weekday(.wide).locale(language)).localizedCapitalized
    }
}
