import SyncdayCore
import GRDB

// Stored as plain text or integers, never as JSON, so dates and enums stay
// comparable and indexable in SQL.

extension LocalDate: @retroactive DatabaseValueConvertible {
    public var databaseValue: DatabaseValue { description.databaseValue }

    public static func fromDatabaseValue(_ dbValue: DatabaseValue) -> LocalDate? {
        String.fromDatabaseValue(dbValue).flatMap(LocalDate.init(parsing:))
    }
}

extension WeekdayMask: @retroactive DatabaseValueConvertible {}
extension Weekday: @retroactive DatabaseValueConvertible {}
extension ColorKey: @retroactive DatabaseValueConvertible {}
extension ThemeMode: @retroactive DatabaseValueConvertible {}
extension ThemeId: @retroactive DatabaseValueConvertible {}
extension Priority: @retroactive DatabaseValueConvertible {}
extension Plan: @retroactive DatabaseValueConvertible {}
extension Frequency: @retroactive DatabaseValueConvertible {}
extension DetailScope: @retroactive DatabaseValueConvertible {}
extension OverrideStatus: @retroactive DatabaseValueConvertible {}
extension MarkOutcome: @retroactive DatabaseValueConvertible {}
extension ReminderAnchor: @retroactive DatabaseValueConvertible {}
extension HabitKind: @retroactive DatabaseValueConvertible {}
extension HabitUnit: @retroactive DatabaseValueConvertible {}
extension RsvpAnswer: @retroactive DatabaseValueConvertible {}
extension GroupRole: @retroactive DatabaseValueConvertible {}
extension EventPolicy: @retroactive DatabaseValueConvertible {}
extension SyncStatus: @retroactive DatabaseValueConvertible {}
