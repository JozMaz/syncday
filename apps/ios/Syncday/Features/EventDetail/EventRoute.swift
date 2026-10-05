import SyncdayCore

/// What the event sheet can push: another event it clashes with, or the editor.
enum EventRoute: Hashable {
    case detail(ruleId: Id, date: LocalDate)
    case edit(ruleId: Id, date: LocalDate)
}
