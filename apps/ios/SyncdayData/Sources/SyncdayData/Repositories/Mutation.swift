import SyncdayCore
import GRDB

/// A synced record the device can edit. Every local write goes through the
/// helpers below, which stamp `updatedAt` and queue the row for push, so no
/// repository can forget either.
public protocol EditableRecord: SyncedRecord {
    var updatedAt: Timestamp { get set }
    var deletedAt: Timestamp? { get set }
}

extension Activity: EditableRecord {}
extension ScheduleRule: EditableRecord {}
extension OccurrenceOverride: EditableRecord {}
extension Reminder: EditableRecord {}
extension ChecklistItem: EditableRecord {}
extension SettingsRecord: EditableRecord {}
extension OccurrenceMark: EditableRecord {}
extension Habit: EditableRecord {}
extension HabitLog: EditableRecord {}
extension FocusSession: EditableRecord {}
extension EventResponse: EditableRecord {}
extension GroupNote: EditableRecord {}
extension DayTemplate: EditableRecord {}

extension Database {
    /// Writes a row as it stands, stamped with `now`, and queues it for push.
    @discardableResult
    public func savePending<T: EditableRecord>(_ row: T, now: Timestamp = timestamp()) throws -> T {
        var row = row
        row.updatedAt = now
        try row.upsert(self)
        try execute(sql: "UPDATE \(T.databaseTableName) SET syncStatus = 'pending' WHERE id = ?", arguments: [row.id])
        return row
    }

    /// Loads a row, lets `change` edit it, and saves it pending. Nil when the row is gone.
    @discardableResult
    public func edit<T: EditableRecord>(
        _ type: T.Type, _ id: Id, now: Timestamp = timestamp(), _ change: (inout T) throws -> Void
    ) throws -> T? {
        guard var row = try T.fetchOne(self, key: id) else { return nil }
        try change(&row)
        return try savePending(row, now: now)
    }

    /// Soft-deletes, so the deletion itself syncs to the server and other devices.
    public func tombstone<T: EditableRecord>(_ type: T.Type, ids: [Id], now: Timestamp = timestamp()) throws {
        for id in ids {
            try edit(T.self, id, now: now) { $0.deletedAt = now }
        }
    }
}

extension DerivableRequest where RowDecoder: SyncRow {
    /// Rows that have not been soft-deleted.
    public func live() -> Self {
        filter(Column("deletedAt") == nil)
    }
}
