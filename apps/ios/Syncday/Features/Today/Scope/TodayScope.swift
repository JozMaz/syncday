import SyncdayCore

/// The slice of the schedule Today shows: everything, personal events, or one
/// group's. The choice is remembered under `storageKey`.
struct TodayScope {
    static let storageKey = "today.scope"

    let scope: Scope
    /// Where a new event made from here goes: the group, if the viewer may add to it.
    let target: Id?

    init(stored: String, directory: Directory) {
        scope = resolveScope(stored, directory.groups.map(\.id))
        target = scopeTarget(scope).flatMap { id in directory.writable.contains { $0.id == id } ? id : nil }
    }

    /// Inside one group's view its name on every card would only repeat itself.
    var hidesGroup: Bool { scopeTarget(scope) != nil }

    func includes(_ segment: DaySegment) -> Bool { inScope(segment, scope) }
}
