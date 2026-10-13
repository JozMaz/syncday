#if DEBUG
import SyncdayCore
import Foundation
import GRDB

/// What the seed made that cannot be found again by its shape.
struct SeededSample: Codable, Sendable {
    var habits: [Id] = []
    var focusSessions: [Id] = []
}

/// Writes a believable fortnight inside one transaction: a recurring week with
/// most past occurrences ticked off and a few skipped, one-offs with
/// checklists, the groups' shared plans, focus time and habits with streaks.
struct SampleSeed {
    static let historyDays = 14

    let db: Database
    let timeZone: TimeZone
    let today: LocalDate
    let minute: Minutes

    init(_ db: Database, timeZone: TimeZone, now: Date = .now) {
        self.db = db
        self.timeZone = timeZone
        today = SyncdayCore.today(in: timeZone, now: now)
        minute = minuteOfDay(in: timeZone, now: now)
    }

    var monday: LocalDate { today.startOfIsoWeek }
    var firstDay: LocalDate { monday.adding(days: -Self.historyDays) }

    func run(groups: [SampleGroup: Id]) throws -> SeededSample {
        let activities = try activityIds()
        var seeded = SeededSample()
        for event in sampleWeek + sampleGroupEvents {
            guard let personal = activities[event.activity] else { continue }
            let groupId = event.group.flatMap { groups[$0] }
            if event.group != nil, groupId == nil { continue }
            let activityId = try ensureInGroup(personal, groupId)
            let (rule, done) = try seedEvent(event, activityId: activityId, groupId: groupId)
            seeded.focusSessions += try seedFocus(event, rule, done: done)
            if event.group == .club { try answerForViewer(event, rule) }
        }
        seeded.habits = try seedHabits()
        return seeded
    }

    func instant(_ day: LocalDate, _ minute: Minutes) -> Timestamp {
        timestamp(toInstant(day, minute, in: timeZone))
    }

    private func activityIds() throws -> [String: Id] {
        let personal = try ActivityRepository.active().filter(Column("groupId") == nil).fetchAll(db)
        var byName = Dictionary(personal.map { ($0.name, $0.id) }, uniquingKeysWith: { first, _ in first })
        // Sample events name their activity in English; a starter activity already
        // made in the person's language stands in for it rather than a second copy.
        for preset in activityPresets where byName[preset.key] == nil {
            if let local = byName[preset.name] { byName[preset.key] = local }
        }
        for (index, preset) in activityPresets.enumerated() where byName[preset.key] == nil {
            byName[preset.key] = try ActivityRepository.create(
                ActivityDraft(
                    name: preset.key, symbol: preset.symbol, color: preset.color,
                    defaultDurationMin: preset.defaultDurationMin, sortOrder: index
                ),
                db
            ).id
        }
        return byName
    }

    private func ensureInGroup(_ activityId: Id, _ groupId: Id?) throws -> Id {
        guard let groupId, let activity = try Activity.fetchOne(db, key: activityId) else { return activityId }
        let inGroup = try Activity.all().live().filter(Column("groupId") == groupId).fetchAll(db)
        if let match = findEquivalentActivity(inGroup, activity) { return match.id }
        return try ActivityRepository.create(
            ActivityDraft(
                name: activity.name, symbol: activity.symbol, color: activity.color,
                defaultDurationMin: activity.defaultDurationMin, sortOrder: activity.sortOrder, groupId: groupId
            ),
            db
        ).id
    }
}
#endif
