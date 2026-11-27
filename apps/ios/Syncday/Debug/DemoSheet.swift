#if DEBUG
import SyncdayCore
import SyncdayData
import Foundation
import GRDB

/// Turns a `SYNCDAY_DEMO_SHEET` name into a router sheet: `kind` or `kind:target`,
/// where the target is `first`, `new`, or a title or name to look for.
enum DemoSheet {
    static func resolve(_ name: String, _ database: AppDatabase) async throws -> Sheet? {
        let parts = name.split(separator: ":", maxSplits: 1).map(String.init)
        let target = parts.count > 1 ? parts[1] : "first"
        let date = DemoToday.selection ?? today(in: .current)
        switch parts.first {
        case "newEvent": return .newEvent(NewEventSeed(date: date))
        case "event": return try await occurrence(target, database, from: date).map { .event(ruleId: $0.0, date: $0.1) }
        case "editEvent": return try await occurrence(target, database, from: date).map { .editEvent(ruleId: $0.0, date: $0.1) }
        case "activity" where target == "new": return .newActivity
        case "activity": return try await activity(target, database).map(Sheet.activity)
        case "habit" where target == "new": return .newHabit(groupId: nil)
        case "habit": return try await habit(target, database).map(Sheet.habit)
        case "paywall": return .paywall(PremiumFeature(rawValue: target))
        case "focus":
            DemoFocus.prepare()
            return try await .focus(DemoFocus.seed(target, database))
        case "team": return try await group(SampleGroup(rawValue: target) ?? .team, database).map(Sheet.team)
        case "fillGap": return .fillGap(FillGapSeed(date: date, startMinute: 1020, endMinute: 1080))
        case "accountType": return .accountType
        case "invite": return .invite(token: target)
        default: return nil
        }
    }

    /// The next event of that title or activity over the coming fortnight, or for
    /// `first` the next one still to come today.
    private static func occurrence(_ target: String, _ database: AppDatabase, from date: LocalDate) async throws -> (Id, LocalDate)? {
        let now = minuteOfDay(in: .current)
        return try await database.reader.read { db in
            if target == "first" {
                let segments = try DaySnapshot.fetch(db, on: date).segments.filter { !$0.continuesFromPrevDay }
                let next = segments.first { $0.startMinute >= now } ?? segments.first
                return next.map { ($0.ruleId, $0.occurrenceDate) }
            }
            for day in date.dates(through: date.adding(days: 13)) {
                let snapshot = try DaySnapshot.fetch(db, on: day)
                if let match = snapshot.segments.first(where: { snapshot.title(of: $0)?.localizedCaseInsensitiveCompare(sampleText(target)) == .orderedSame }) {
                    return (match.ruleId, match.occurrenceDate)
                }
            }
            return nil
        }
    }

    /// `family`, `team` or `club` opens that group's first activity.
    private static func activity(_ target: String, _ database: AppDatabase) async throws -> Id? {
        if let sample = SampleGroup(rawValue: target) {
            guard let groupId = try await group(sample, database) else { return nil }
            return try await database.reader.read { db in
                try ActivityRepository.active().filter(Column("groupId") == groupId).fetchOne(db)?.id
            }
        }
        return try await database.reader.read { db in
            let activities = try ActivityRepository.active().filter(Column("groupId") == nil).fetchAll(db)
            let name = activityPresets.first { $0.key == target }?.name ?? target
            return (target == "first" ? activities.first : activities.first { $0.name.localizedCaseInsensitiveCompare(name) == .orderedSame })?.id
        }
    }

    private static func habit(_ target: String, _ database: AppDatabase) async throws -> Id? {
        try await database.reader.read { db in
            let habits = try HabitRepository.active().fetchAll(db)
            return (target == "first" ? habits.first : habits.first { $0.name.localizedCaseInsensitiveCompare(sampleText(target)) == .orderedSame })?.id
        }
    }

    private static func group(_ sample: SampleGroup, _ database: AppDatabase) async throws -> Id? {
        try await database.reader.read { db in try GroupRepository.active().fetchAll(db).first { $0.name == sample.name }?.id }
    }
}
#endif
