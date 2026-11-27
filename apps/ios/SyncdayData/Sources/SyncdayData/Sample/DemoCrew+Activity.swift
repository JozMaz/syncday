#if DEBUG
import SyncdayCore
import Foundation
import GRDB

/// What the other people in the sample groups have been up to: who added
/// which event, their notes, their answers and their progress on shared goals.
extension DemoCrew {
    func populate(_ seed: SampleSeed) throws {
        for sample in SampleGroup.allCases {
            guard let groupId = groups[sample] else { continue }
            try sign(groupId, authors: authors(sample), owner: owners[sample] ?? viewerId, seed.db)
            try assign(sample, groupId, seed.db)
            try post(sample, groupId, seed)
            try answer(groupId, others: others[sample] ?? [], seed)
            if let goal = demoSharedGoals[sample] { try share(goal, groupId, others: others[sample] ?? [], seed) }
        }
    }

    private func sign(_ groupId: Id, authors: [Id], owner: Id, _ db: Database) throws {
        let rules = try RuleRepository.active().filter(Column("groupId") == groupId).fetchAll(db)
        for rule in rules {
            let author = authors[Int(sampleHash(rule.title ?? rule.id)) % authors.count]
            try db.execute(sql: "UPDATE scheduleRules SET authorId = ? WHERE id = ?", arguments: [author, rule.id])
            try db.execute(sql: "UPDATE checklistItems SET authorId = ? WHERE ruleId = ?", arguments: [author, rule.id])
        }
        try db.execute(sql: "UPDATE activities SET authorId = ? WHERE groupId = ?", arguments: [owner, groupId])
    }

    private func assign(_ sample: SampleGroup, _ groupId: Id, _ db: Database) throws {
        let members = [viewerId] + (others[sample] ?? [])
        for (title, index) in DemoGroupSetup.of(sample).assignees {
            try db.execute(
                sql: "UPDATE scheduleRules SET assigneeId = ? WHERE groupId = ? AND title = ?",
                arguments: [members[index], groupId, sampleText(title)]
            )
        }
    }

    private func post(_ sample: SampleGroup, _ groupId: Id, _ seed: SampleSeed) throws {
        let author = owners[sample] == viewerId ? others[sample]?.first : owners[sample]
        for note in DemoGroupSetup.of(sample).notes {
            let at = timestamp(Date.now.addingTimeInterval(-note.hoursAgo * 3600))
            try GroupNote(id: newId(), groupId: groupId, authorId: author, text: sampleText(note.text), createdAt: at, updatedAt: at)
                .upsert(seed.db)
        }
    }

    /// Everyone else's answers to the coming week of the group's events.
    private func answer(_ groupId: Id, others: [Id], _ seed: SampleSeed) throws {
        let rules = try RuleRepository.active().filter(Column("groupId") == groupId).fetchAll(seed.db)
        let now = timestamp()
        for rule in rules {
            for day in seed.today.dates(through: seed.today.adding(days: 7)) where rule.occurs(on: day) {
                for (index, person) in others.enumerated() {
                    let key = "\(day)\(rule.title ?? "")\(index)"
                    let answer: RsvpAnswer = chance(key, 0.65) ? .going : chance("\(key)maybe", 0.5) ? .maybe : .no
                    try EventResponse(
                        id: newId(), ruleId: rule.id, occurrenceDate: day, answer: answer, groupId: groupId, authorId: person,
                        createdAt: now, updatedAt: now
                    ).upsert(seed.db)
                }
            }
        }
    }

    /// A goal the viewer set for the group, with a fortnight of everyone's logs.
    private func share(_ goal: HabitDraft, _ groupId: Id, others: [Id], _ seed: SampleSeed) throws {
        var named = goal
        named.name = sampleText(goal.name)
        let habit = try seed.createHabit(named, sortOrder: 10, groupId: groupId, authorId: viewerId)
        let days = daysBetween(seed.today.adding(days: -SampleSeed.historyDays), seed.today)
        for (index, person) in ([viewerId] + others).enumerated() {
            let author: Id? = person == viewerId ? nil : person
            for day in days where chance("\(day)\(goal.name)\(index)", 0.7) {
                try seed.log(habit, on: day, minute: goal.windowFrom + 30, amount: goal.target, authorId: author)
            }
            let steps = Int(sampleHash("\(index)\(goal.name)") % UInt32(goal.target / goal.step + 1))
            if steps > 0 {
                try seed.log(habit, on: seed.today, minute: seed.minute, amount: steps * goal.step, authorId: author)
            }
        }
    }
}
#endif
