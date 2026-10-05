import SyncdayCore
import UserNotifications

/// The buttons iOS shows under a notification. Each acts without opening the
/// app; iOS wakes it in the background to do the work.
enum NotificationCategories {
    static let logAction = "log"
    static let carryAction = "carry"
    static let reviewCategory = "digest.review"

    /// One category per glass size, since the button reads "+250 ml".
    static func all(for habits: [Habit]) -> Set<UNNotificationCategory> {
        var categories: [String: UNNotificationCategory] = [:]
        for habit in habits {
            let id = habitCategoryId(habit)
            guard categories[id] == nil else { continue }
            let title = habit.kind == .check ? String(localized: "Done") : formatStep(habit.step, habit.unit)
            categories[id] = UNNotificationCategory(
                identifier: id, actions: [UNNotificationAction(identifier: logAction, title: title, options: [])],
                intentIdentifiers: []
            )
        }
        categories[reviewCategory] = UNNotificationCategory(
            identifier: reviewCategory,
            actions: [UNNotificationAction(identifier: carryAction, title: String(localized: "Move unfinished to tomorrow"), options: [])],
            intentIdentifiers: []
        )
        return Set(categories.values)
    }
}
