import SyncdayCore
import SyncdayData
import Observation

/// The editor's working copy of a habit, written to the store only on save.
@Observable
final class HabitForm {
    let habitId: Id?
    var draft = waterPreset
    var audience: HabitAudience

    init(habitId: Id?, groupId: Id?) {
        self.habitId = habitId
        audience = HabitAudience(groupId: groupId)
    }

    private var loaded = false

    var isNew: Bool { habitId == nil }

    /// Reads the saved habit once, so coming back from the paywall keeps the edits.
    func load(_ database: AppDatabase) async {
        guard !loaded, let habitId, let habit = try? await HabitRepository(database).find(habitId) else { return }
        loaded = true
        draft = habit.draft
        audience = HabitAudience(groupId: habit.groupId, assigneeId: habit.assigneeId)
    }

    func save(_ database: AppDatabase) async throws {
        let (draft, audience) = (draft.trimmed, audience)
        let habits = HabitRepository(database)
        if let habitId {
            try await habits.update(habitId) { $0.apply(draft, audience: audience) }
        } else {
            try await habits.append(draft, audience: audience)
        }
    }

    func delete(_ database: AppDatabase) async throws {
        guard let habitId else { return }
        try await HabitRepository(database).delete(habitId)
    }
}
