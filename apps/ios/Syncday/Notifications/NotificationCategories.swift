import SyncdayCore
import UserNotifications

/// The buttons iOS shows under a notification. Each acts without opening the
/// app; iOS wakes it in the background to do the work. Both change the
/// account's data, so a locked phone asks for Face ID or the passcode first.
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
                identifier: id, actions: [action(logAction, title)], intentIdentifiers: []
            )
        }
        categories[reviewCategory] = UNNotificationCategory(
            identifier: reviewCategory, actions: [action(carryAction, String(localized: "Move unfinished to tomorrow"))],
            intentIdentifiers: []
        )
        return Set(categories.values)
    }

    private static func action(_ identifier: String, _ title: String) -> UNNotificationAction {
        UNNotificationAction(identifier: identifier, title: title, options: .authenticationRequired)
    }
}
