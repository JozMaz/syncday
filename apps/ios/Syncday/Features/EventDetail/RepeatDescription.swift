import SyncdayCore
import SyncdayUI
import Foundation

extension ScheduleRule {
    /// "Every day", "Every 2 weeks · Mon, Wed", "Does not repeat".
    var repeatDescription: String {
        switch freq {
        case .none:
            return String(localized: "Does not repeat")
        case .daily:
            return interval > 1 ? String(localized: "Every \(interval) days") : String(localized: "Every day")
        case .weekly:
            let every = interval > 1 ? String(localized: "Every \(interval) weeks") : String(localized: "Every week")
            guard let mask = byWeekday, !mask.isEmpty else { return every }
            return "\(every) · \(mask.describe())"
        case .monthly:
            return interval > 1 ? String(localized: "Every \(interval) months") : String(localized: "Every month")
        }
    }
}
