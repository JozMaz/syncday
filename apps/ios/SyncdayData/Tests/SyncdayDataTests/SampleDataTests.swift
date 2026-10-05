import SyncdayCore
import Foundation
import GRDB
import Testing
@testable import SyncdayData

struct SampleDaysTests {
    @Test(arguments: [
        ("Gym2026-09-21", UInt32(1_945_064_403)),
        ("Water2026-09-21", 3_458_763_823),
        ("MeetingTeam stand-up2026-09-30", 4_187_501_456),
        ("Squats 5×5", 4_152_411_676),
        ("Deep work😀", 3_228_532_536),
    ])
    func hashesLikeTheOldApp(key: String, expected: UInt32) {
        #expect(sampleHash(key) == expected)
    }

    @Test func drawsTheSameCoinEveryTime() {
        #expect(chance("Water2026-09-21", 0.8) == false)
        #expect(chance("Water2026-09-21", 0.85) == true)
        #expect(chance("Gym2026-09-21", 0.8) == chance("Gym2026-09-21", 0.8))
    }

    @Test func listsDaysUpToButNotIncludingTheEnd() {
        #expect(daysBetween("2026-09-28", "2026-10-01") == ["2026-09-28", "2026-09-29", "2026-09-30"])
        #expect(daysBetween("2026-10-01", "2026-10-01").isEmpty)
    }

    @Test func placesEventsOnTheirDays() {
        let monday: LocalDate = "2026-09-28"
        let gym = SampleEvent("Gym", start: "18:00", minutes: 75, freq: .weekly, weekdays: [.monday, .wednesday])
        let review = SampleEvent("Meeting", start: "14:00", minutes: 90, freq: .none, dayOffset: 3)
        let breakfast = SampleEvent("Breakfast", start: "07:15", minutes: 30, freq: .daily)

        #expect(occursOn(gym, "2026-09-30", monday: monday))
        #expect(!occursOn(gym, "2026-09-29", monday: monday))
        #expect(occursOn(review, "2026-10-01", monday: monday))
        #expect(!occursOn(review, "2026-10-08", monday: monday))
        #expect(occursOn(breakfast, "2026-10-04", monday: monday))
    }

    @Test func readsClockTimes() {
        #expect(minutesOf("07:45") == 465)
        #expect(minutesOf("23:00") == 1380)
    }
}

struct SampleMatchTests {
    func rule(start: Minutes, minutes: DurationMinutes, freq: Frequency, title: String? = nil) -> ScheduleRule {
        ScheduleRule(
            id: "r1", activityId: "a1", title: title, startMinute: start, durationMin: minutes, freq: freq,
            startDate: "2026-09-14", createdAt: "", updatedAt: ""
        )
    }

    @Test func recognisesASampleRuleByItsShape() {
        #expect(isSampleRule(rule(start: 570, minutes: 15, freq: .weekly, title: "Team stand-up"), activityName: "Meeting"))
        #expect(isSampleRule(rule(start: 1380, minutes: 480, freq: .daily), activityName: "Sleep"))
    }

    @Test func leavesThePersonsOwnRulesAlone() {
        #expect(!isSampleRule(rule(start: 570, minutes: 15, freq: .weekly, title: "Stand-up"), activityName: "Meeting"))
        #expect(!isSampleRule(rule(start: 1380, minutes: 480, freq: .daily), activityName: "Rest"))
        #expect(!isSampleRule(rule(start: 1380, minutes: 420, freq: .daily), activityName: "Sleep"))
    }
}

struct SampleDataTests {
    let database = try! AppDatabase.inMemory()
    let storage = MemoryKeyValueStore()
    var sample: SampleData { SampleData(database: database, storage: storage) }

    @Test func loadsAndTakesBackTheSampleData() async throws {
        try await database.writer.write { db in
            try ScheduleGroup(id: "g1", name: SampleGroup.team.name, ownerId: "me", eventPolicy: .everyone, ownerPlan: .free, createdAt: "", updatedAt: "")
                .insert(db)
        }
        try await sample.load(groups: [.team: "g1"])
        #expect(sample.isLoaded)
        let rules = try fetchAll(database, ScheduleRule.self)
        #expect(rules.count == sampleWeek.count + sampleGroupEvents.filter { $0.group == .team }.count)
        #expect(try fetchAll(database, Habit.self).count == sampleHabits.count)
        #expect(try !fetchAll(database, OccurrenceMark.self).isEmpty)
        #expect(try !fetchAll(database, FocusSession.self).isEmpty)

        let groups = try await sample.unload()
        #expect(groups == ["g1"])
        #expect(!sample.isLoaded)
        #expect(try fetchAll(database, ScheduleRule.self).allSatisfy(\.isDeleted))
        #expect(try fetchAll(database, Habit.self).allSatisfy(\.isDeleted))
    }

    @Test func demoFillsTheGroupsWithOtherPeople() throws {
        let viewer = Account(id: "me", firstName: "Alex", color: .blue, onboarded: true, accountType: .family)
        try sample.loadDemo(viewer: viewer, themeMode: .dark)
        #expect(try fetchAll(database, ScheduleGroup.self).count == SampleGroup.allCases.count)
        #expect(try fetchAll(database, GroupMember.self).count == 8 + SampleGroup.allCases.count)
        #expect(try fetchAll(database, GroupNote.self).allSatisfy { $0.authorId != nil && $0.authorId != "me" })
        #expect(try fetchAll(database, ScheduleRule.self).filter { $0.groupId != nil }.allSatisfy { $0.authorId != nil })
        #expect(try database.reader.read(SettingsRepository.fetch).themeMode == .dark)
    }
}
