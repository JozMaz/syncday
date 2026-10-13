import GRDB

/// Column names match the JSON keys of the sync API, so records map straight
/// across with Codable. There are no foreign keys: rows arrive from the server
/// in pages and from other people's devices, and a constraint would turn an
/// out-of-order page into a failed sync. Deletes are soft anyway.
enum Schema {
    static func migrator() -> DatabaseMigrator {
        var migrator = DatabaseMigrator()
        migrator.registerMigration("v1", migrate: createTables)
        migrator.registerMigration("v2-checklist-indent") { db in
            try db.alter(table: "checklistItems") { t in t.add(column: "indent", .integer) }
        }
        migrator.registerMigration("v3-day-templates") { db in
            try db.create(table: "dayTemplates") { t in
                t.primaryKey("id", .text)
                t.column("name", .text).notNull()
                t.column("items", .text).notNull()
                synced(t)
            }
        }
        return migrator
    }

    private static func createTables(_ db: Database) throws {
        try db.create(table: "activities") { t in
            t.primaryKey("id", .text)
            t.column("name", .text).notNull()
            t.column("symbol", .text).notNull()
            t.column("color", .text).notNull()
            t.column("defaultDurationMin", .integer).notNull()
            t.column("sortOrder", .integer).notNull().defaults(to: 0)
            t.column("isArchived", .boolean).notNull().defaults(to: false)
            shared(t)
            synced(t)
        }
        try db.create(index: "activities_sort_idx", on: "activities", columns: ["sortOrder"])

        try db.create(table: "scheduleRules") { t in
            t.primaryKey("id", .text)
            t.column("activityId", .text).notNull().indexed()
            t.column("title", .text)
            t.column("notes", .text)
            t.column("startMinute", .integer).notNull()
            t.column("durationMin", .integer).notNull()
            t.column("freq", .text).notNull().defaults(to: "none")
            t.column("detailScope", .text).notNull().defaults(to: "series")
            t.column("interval", .integer).notNull().defaults(to: 1)
            t.column("byWeekday", .integer)
            t.column("byMonthDay", .integer)
            t.column("startDate", .text).notNull()
            t.column("untilDate", .text)
            t.column("priority", .text).notNull().defaults(to: "none")
            t.column("assigneeId", .text)
            shared(t)
            synced(t)
        }
        try db.create(index: "rules_window_idx", on: "scheduleRules", columns: ["startDate", "untilDate"])

        try db.create(table: "occurrenceOverrides") { t in
            t.primaryKey("id", .text)
            t.column("ruleId", .text).notNull()
            t.column("occurrenceDate", .text).notNull()
            t.column("status", .text).notNull()
            t.column("startMinute", .integer)
            t.column("durationMin", .integer)
            t.column("activityId", .text)
            t.column("title", .text)
            t.column("notes", .text)
            t.column("priority", .text)
            shared(t)
            synced(t)
        }
        // Not unique: two devices can each override the same day offline, and
        // refusing the second copy on pull would wedge sync.
        try db.create(index: "overrides_occurrence_idx", on: "occurrenceOverrides", columns: ["ruleId", "occurrenceDate"])

        try db.create(table: "reminders") { t in
            t.primaryKey("id", .text)
            t.column("ruleId", .text).notNull().indexed()
            t.column("anchor", .text).notNull().defaults(to: "start")
            t.column("offsetMin", .integer).notNull()
            t.column("enabled", .boolean).notNull().defaults(to: true)
            synced(t)
        }

        try db.create(table: "checklistItems") { t in
            t.primaryKey("id", .text)
            t.column("ruleId", .text).notNull()
            t.column("occurrenceDate", .text)
            t.column("text", .text).notNull()
            t.column("doneOn", .text)
            t.column("sortOrder", .integer).notNull().defaults(to: 0)
            shared(t)
            synced(t)
        }
        try db.create(index: "checklist_scope_idx", on: "checklistItems", columns: ["ruleId", "occurrenceDate"])

        try db.create(table: "userSettings") { t in
            t.primaryKey("id", .text)
            t.column("themeMode", .text).notNull()
            t.column("accentLight", .text).notNull()
            t.column("accentDark", .text).notNull()
            t.column("weekStart", .integer).notNull()
            t.column("defaultReminders", .jsonText).notNull()
            t.column("quietHoursEnabled", .boolean).notNull()
            t.column("quietHoursFrom", .integer).notNull()
            t.column("quietHoursTo", .integer).notNull()
            t.column("briefingMinute", .integer)
            t.column("reviewMinute", .integer)
            t.column("themeId", .text).notNull()
            synced(t)
        }

        try db.create(table: "occurrenceMarks") { t in
            t.primaryKey("id", .text)
            t.column("ruleId", .text).notNull()
            t.column("occurrenceDate", .text).notNull()
            t.column("outcome", .text).notNull()
            synced(t)
        }
        try db.create(index: "marks_occurrence_idx", on: "occurrenceMarks", columns: ["ruleId", "occurrenceDate"])

        try db.create(table: "habits") { t in
            t.primaryKey("id", .text)
            t.column("name", .text).notNull()
            t.column("symbol", .text).notNull()
            t.column("color", .text).notNull()
            t.column("kind", .text).notNull()
            t.column("unit", .text).notNull()
            t.column("target", .integer).notNull()
            t.column("step", .integer).notNull()
            t.column("byWeekday", .integer)
            t.column("remindEveryMin", .integer)
            t.column("windowFrom", .integer).notNull()
            t.column("windowTo", .integer).notNull()
            t.column("sortOrder", .integer).notNull().defaults(to: 0)
            t.column("isArchived", .boolean).notNull().defaults(to: false)
            t.column("assigneeId", .text)
            shared(t)
            synced(t)
        }

        try db.create(table: "habitLogs") { t in
            t.primaryKey("id", .text)
            t.column("habitId", .text).notNull()
            t.column("date", .text).notNull()
            t.column("amount", .integer).notNull()
            t.column("minute", .integer).notNull()
            shared(t)
            synced(t)
        }
        try db.create(index: "habit_logs_habit_date_idx", on: "habitLogs", columns: ["habitId", "date"])

        try db.create(table: "focusSessions") { t in
            t.primaryKey("id", .text)
            t.column("activityId", .text)
            t.column("ruleId", .text)
            t.column("date", .text).notNull().indexed()
            t.column("startedAt", .text).notNull()
            t.column("minutes", .integer).notNull()
            synced(t)
        }

        try db.create(table: "eventResponses") { t in
            t.primaryKey("id", .text)
            t.column("ruleId", .text).notNull()
            t.column("occurrenceDate", .text).notNull()
            t.column("answer", .text).notNull()
            shared(t)
            synced(t)
        }
        try db.create(index: "responses_occurrence_idx", on: "eventResponses", columns: ["ruleId", "occurrenceDate"])

        try db.create(table: "groupNotes") { t in
            t.primaryKey("id", .text)
            t.column("text", .text).notNull()
            shared(t)
            synced(t)
        }

        try db.create(table: "groups") { t in
            t.primaryKey("id", .text)
            t.column("name", .text).notNull()
            t.column("ownerId", .text).notNull()
            t.column("eventPolicy", .text).notNull().defaults(to: "everyone")
            t.column("ownerPlan", .text).notNull().defaults(to: "free")
            t.column("workFrom", .integer)
            t.column("workTo", .integer)
            mirrored(t)
        }

        try db.create(table: "groupMembers") { t in
            t.primaryKey("id", .text)
            t.column("groupId", .text).notNull().indexed()
            t.column("userId", .text).notNull()
            t.column("role", .text).notNull().defaults(to: "member")
            t.column("shareBusy", .boolean).notNull().defaults(to: false)
            mirrored(t)
        }

        try db.create(table: "profiles") { t in
            t.primaryKey("id", .text)
            t.column("email", .text)
            t.column("firstName", .text)
            t.column("lastName", .text)
            t.column("avatarUrl", .text)
            t.column("color", .text)
            t.column("updatedAt", .text).notNull()
        }

        try db.create(table: "localState") { t in
            t.primaryKey("key", .text)
            t.column("value", .text).notNull()
        }
    }

    private static func shared(_ t: TableDefinition) {
        t.column("groupId", .text).indexed()
        t.column("authorId", .text)
    }

    /// `syncStatus` is local bookkeeping: `pending` until the server has the row.
    private static func synced(_ t: TableDefinition) {
        t.column("createdAt", .text).notNull()
        t.column("updatedAt", .text).notNull()
        t.column("deletedAt", .text)
        t.column("syncStatus", .text).notNull().defaults(to: "pending").indexed()
    }

    private static func mirrored(_ t: TableDefinition) {
        t.column("createdAt", .text).notNull()
        t.column("updatedAt", .text).notNull()
        t.column("deletedAt", .text)
    }
}
