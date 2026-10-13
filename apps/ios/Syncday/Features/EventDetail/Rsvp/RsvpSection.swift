import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// Going, maybe or not: your own answer and everyone else's, for a group event.
/// Answers are a club feature of the group's owner, so the lock follows their plan.
struct RsvpSection: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Directory.self) private var directory
    @Environment(Session.self) private var session
    let rule: ScheduleRule
    let date: LocalDate
    let event: EventSnapshot

    var body: some View {
        if let groupId = rule.groupId {
            Section("Who is coming") {
                if directory.group(groupId).map({ isPro($0.group.ownerPlan) }) == true {
                    answers(groupId)
                } else {
                    LockedRow(feature: .largeGroups, label: "See who is coming")
                }
            }
            .themedRows()
        }
    }

    @ViewBuilder
    private func answers(_ groupId: Id) -> some View {
        let (summary, mine) = event.rsvp(on: date, viewerId: session.viewerId)
        VStack(alignment: .leading, spacing: Spacing.md) {
            HStack(spacing: Spacing.sm) {
                ForEach(RsvpAnswer.allCases, id: \.self) { answer in
                    RsvpButton(answer: answer, selected: mine == answer, count: summary[answer].count) {
                        respond(answer, groupId: groupId)
                    }
                }
            }
            if !summary.going.isEmpty || !summary.maybe.isEmpty {
                RsvpAttendees(summary: summary).transition(.opacity)
            }
        }
        .padding(.vertical, Spacing.xs)
        .animation(.smooth, value: summary)
    }

    private func respond(_ answer: RsvpAnswer, groupId: Id) {
        let club = ClubRepository(environment.database)
        let (ruleId, date, viewerId) = (rule.id, date, session.viewerId)
        Task { try? await club.answer(ruleId, on: date, groupId: groupId, answer, viewerId: viewerId) }
    }
}
