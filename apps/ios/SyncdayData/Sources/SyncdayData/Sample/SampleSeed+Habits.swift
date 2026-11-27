#if DEBUG
import SyncdayCore
import GRDB

extension SampleSeed {
    /// The sample habits with a fortnight of logs, reusing any the person
    /// already has. Returns only the ones it created.
    func seedHabits() throws -> [Id] {
        let personal = try HabitRepository.active().filter(Column("groupId") == nil).fetchAll(db)
        let existing = Dictionary(personal.map { ($0.name, $0) }, uniquingKeysWith: { first, _ in first })
        var created: [Id] = []
        for (order, sample) in sampleHabits.enumerated() {
            // Found by symbol, since preset names are in the person's language and the sample is in English.
            guard var preset = habitPresets.first(where: { $0.symbol == sample.symbol }) else { continue }
            preset.name = sampleText(sample.name)
            let habit = try existing[preset.name] ?? createHabit(preset, sortOrder: order)
            if existing[preset.name] == nil { created.append(habit.id) }

            for day in daysBetween(today.adding(days: -Self.historyDays), today) {
                let amount = chance("\(sample.name)\(day)", sample.hitRate) ? preset.target : preset.step
                try log(habit, on: day, minute: 12 * 60, amount: amount)
            }
            try log(habit, on: today, minute: minute, amount: preset.step * 2)
        }
        return created
    }

    func createHabit(_ draft: HabitDraft, sortOrder: Int, groupId: Id? = nil, authorId: Id? = nil) throws -> Habit {
        let since = instant(today.adding(days: -Self.historyDays), 0)
        return try db.savePending(
            Habit(
                id: newId(), draft: draft, sortOrder: sortOrder, groupId: groupId, authorId: authorId,
                createdAt: since, updatedAt: since
            )
        )
    }

    func log(_ habit: Habit, on day: LocalDate, minute: Minutes, amount: Int, authorId: Id? = nil) throws {
        let now = timestamp()
        try db.savePending(
            HabitLog(
                id: newId(), habitId: habit.id, date: day, amount: amount, minute: minute, groupId: habit.groupId,
                authorId: authorId, createdAt: now, updatedAt: now
            ),
            now: now
        )
    }
}
#endif
