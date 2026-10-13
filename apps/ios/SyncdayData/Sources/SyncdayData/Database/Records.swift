import SyncdayCore
import GRDB

/// A row the device writes and pushes. The table name doubles as the key the
/// sync API uses for it, so one name can never drift between storage and wire.
public protocol SyncedRecord: SyncRow, Codable, FetchableRecord, PersistableRecord, Sendable {}

/// A row the server owns: it only ever arrives through pull and is never pushed,
/// which is what stops a device writing itself into a group or handing itself a role.
public protocol MirroredRecord: SyncRow, Codable, FetchableRecord, PersistableRecord, Sendable {}

extension Activity: SyncedRecord, @retroactive FetchableRecord, @retroactive PersistableRecord, @retroactive MutablePersistableRecord,
    @retroactive EncodableRecord, @retroactive TableRecord {
    public static let databaseTableName = "activities"
}

extension ScheduleRule: SyncedRecord, @retroactive FetchableRecord, @retroactive PersistableRecord, @retroactive MutablePersistableRecord,
    @retroactive EncodableRecord, @retroactive TableRecord {
    public static let databaseTableName = "scheduleRules"
}

extension OccurrenceOverride: SyncedRecord, @retroactive FetchableRecord, @retroactive PersistableRecord, @retroactive MutablePersistableRecord,
    @retroactive EncodableRecord, @retroactive TableRecord {
    public static let databaseTableName = "occurrenceOverrides"
}

extension Reminder: SyncedRecord, @retroactive FetchableRecord, @retroactive PersistableRecord, @retroactive MutablePersistableRecord,
    @retroactive EncodableRecord, @retroactive TableRecord {
    public static let databaseTableName = "reminders"
}

extension ChecklistItem: SyncedRecord, @retroactive FetchableRecord, @retroactive PersistableRecord, @retroactive MutablePersistableRecord,
    @retroactive EncodableRecord, @retroactive TableRecord {
    public static let databaseTableName = "checklistItems"
}

extension SettingsRecord: SyncedRecord, @retroactive FetchableRecord, @retroactive PersistableRecord, @retroactive MutablePersistableRecord,
    @retroactive EncodableRecord, @retroactive TableRecord {
    public static let databaseTableName = "userSettings"
}

extension OccurrenceMark: SyncedRecord, @retroactive FetchableRecord, @retroactive PersistableRecord, @retroactive MutablePersistableRecord,
    @retroactive EncodableRecord, @retroactive TableRecord {
    public static let databaseTableName = "occurrenceMarks"
}

extension Habit: SyncedRecord, @retroactive FetchableRecord, @retroactive PersistableRecord, @retroactive MutablePersistableRecord,
    @retroactive EncodableRecord, @retroactive TableRecord {
    public static let databaseTableName = "habits"
}

extension HabitLog: SyncedRecord, @retroactive FetchableRecord, @retroactive PersistableRecord, @retroactive MutablePersistableRecord,
    @retroactive EncodableRecord, @retroactive TableRecord {
    public static let databaseTableName = "habitLogs"
}

extension FocusSession: SyncedRecord, @retroactive FetchableRecord, @retroactive PersistableRecord, @retroactive MutablePersistableRecord,
    @retroactive EncodableRecord, @retroactive TableRecord {
    public static let databaseTableName = "focusSessions"
}

extension DayTemplate: SyncedRecord, @retroactive FetchableRecord, @retroactive PersistableRecord, @retroactive MutablePersistableRecord,
    @retroactive EncodableRecord, @retroactive TableRecord {
    public static let databaseTableName = "dayTemplates"
}

extension EventResponse: SyncedRecord, @retroactive FetchableRecord, @retroactive PersistableRecord, @retroactive MutablePersistableRecord,
    @retroactive EncodableRecord, @retroactive TableRecord {
    public static let databaseTableName = "eventResponses"
}

extension GroupNote: SyncedRecord, @retroactive FetchableRecord, @retroactive PersistableRecord, @retroactive MutablePersistableRecord,
    @retroactive EncodableRecord, @retroactive TableRecord {
    public static let databaseTableName = "groupNotes"
}

extension ScheduleGroup: MirroredRecord, @retroactive FetchableRecord, @retroactive PersistableRecord, @retroactive MutablePersistableRecord,
    @retroactive EncodableRecord, @retroactive TableRecord {
    public static let databaseTableName = "groups"
}

extension GroupMember: MirroredRecord, @retroactive FetchableRecord, @retroactive PersistableRecord, @retroactive MutablePersistableRecord,
    @retroactive EncodableRecord, @retroactive TableRecord {
    public static let databaseTableName = "groupMembers"
}

extension Profile: MirroredRecord, @retroactive FetchableRecord, @retroactive PersistableRecord, @retroactive MutablePersistableRecord,
    @retroactive EncodableRecord, @retroactive TableRecord {
    public static let databaseTableName = "profiles"
}

/// One registry drives push, pull and wiping, so a new table cannot be added to
/// one of them and forgotten in the others. Order matters on pull: parents land
/// before the rows that point at them.
public enum SyncTables {
    public static let synced: [any SyncedRecord.Type] = [
        Activity.self, ScheduleRule.self, OccurrenceOverride.self, Reminder.self, ChecklistItem.self,
        SettingsRecord.self, OccurrenceMark.self, Habit.self, HabitLog.self, FocusSession.self,
        EventResponse.self, GroupNote.self, DayTemplate.self,
    ]

    public static let mirrored: [any MirroredRecord.Type] = [ScheduleGroup.self, GroupMember.self, Profile.self]

    /// Tables holding rows that belong to a group, purged when you leave it.
    public static let groupScoped: [String] = [
        "activities", "scheduleRules", "occurrenceOverrides", "checklistItems", "habits", "habitLogs",
        "eventResponses", "groupNotes",
    ]
}
