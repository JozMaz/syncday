#if DEBUG
import SyncdayCore

/// Someone else in a sample group. Only demo mode can make them: on a real
/// account the server owns who is in a group.
struct DemoPerson: Sendable {
    let firstName: String
    let lastName: String
    let color: ColorKey
    let role: GroupRole
}

/// How each sample group is set up around the viewer.
struct DemoGroupSetup: Sendable {
    let viewerRole: GroupRole
    let policy: EventPolicy
    let workHours: (from: Minutes, to: Minutes)?
    let people: [DemoPerson]
    let notes: [(text: String, hoursAgo: Double)]

    static func of(_ group: SampleGroup) -> DemoGroupSetup {
        switch group {
        case .family:
            DemoGroupSetup(
                viewerRole: .owner, policy: .everyone, workHours: nil,
                people: [
                    DemoPerson(firstName: "Eva", lastName: "Nováková", color: .rose, role: .editor),
                    DemoPerson(firstName: "Tomáš", lastName: "Novák", color: .green, role: .member),
                ],
                notes: [("Grandma is coming on Saturday, dinner moves to six!", 3)]
            )
        case .team:
            DemoGroupSetup(
                viewerRole: .editor, policy: .editors, workHours: (540, 1050),
                people: [
                    DemoPerson(firstName: "Petra", lastName: "Svobodová", color: .violet, role: .owner),
                    DemoPerson(firstName: "Jakub", lastName: "Dvořák", color: .orange, role: .member),
                    DemoPerson(firstName: "Lucie", lastName: "Černá", color: .teal, role: .member),
                ],
                notes: [
                    ("Release moves to Friday. Design review stays on Thursday.", 1.5),
                    ("Client call notes are in the shared drive.", 26),
                ]
            )
        case .club:
            DemoGroupSetup(
                viewerRole: .member, policy: .owner, workHours: nil,
                people: [
                    DemoPerson(firstName: "Ondřej", lastName: "Marek", color: .amber, role: .owner),
                    DemoPerson(firstName: "Anna", lastName: "Veselá", color: .pink, role: .member),
                    DemoPerson(firstName: "Filip", lastName: "Horák", color: .sky, role: .member),
                ],
                notes: [("Track is closed on Thursday, intervals start from the boathouse.", 5)]
            )
        }
    }
}

/// Goals set for a whole group, so the shared goals card has people on it.
let demoSharedGoals: [SampleGroup: HabitDraft] = [
    .family: HabitDraft(
        name: "Read together", symbol: "book.closed.fill", color: .amber, kind: .counter, unit: .min,
        target: 20, step: 5, windowFrom: 1080, windowTo: 1290
    ),
    .team: HabitDraft(
        name: "Steps challenge", symbol: "figure.walk", color: .green, kind: .counter, unit: .steps,
        target: 10000, step: 1000, windowFrom: 480, windowTo: 1260
    ),
]
#endif
