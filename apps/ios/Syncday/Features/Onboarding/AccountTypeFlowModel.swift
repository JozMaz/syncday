import SyncdayCore
import SyncdayData
import Foundation
import Observation

/// The type is saved on the server as soon as it is chosen, but the account is
/// only handed to the session at the very end, so the gate stays up until the
/// last step is through.
@Observable
final class AccountTypeFlowModel {
    enum Step { case type, group, calendar, notifications, pro }

    var type: AccountType
    /// Set once iOS says it has never asked about notifications; only then is
    /// there a step to explain them before its prompt.
    var asksNotifications = false
    private(set) var step = Step.type
    private(set) var isBusy = false
    private(set) var error: String?
    private var saved: Account?

    init(type: AccountType?) {
        self.type = type ?? .personal
        #if DEBUG
        if case .onboarding(let step, let type)? = DemoRoute.current {
            self.step = step
            self.type = type
        }
        #endif
    }

    func chooseType(_ environment: AppEnvironment) async {
        await attempt {
            saved = try await environment.accountEndpoints.updateProfile(ProfilePatch(accountType: type))
            step = type.profile.createsGroup ? .group : afterGroup(environment)
        }
    }

    func createGroup(_ setup: GroupSetup, _ environment: AppEnvironment) async {
        let service = GroupSetupService(groups: environment.groupEndpoints)
        await attempt {
            try await service.create(setup) { invite in
                await ShareSheet.present(inviteMessage(invite.groupName, invite.link, from: invite.invitedByName))
            }
            step = afterGroup(environment)
        }
    }

    func skipGroup(_ environment: AppEnvironment) {
        error = nil
        step = afterGroup(environment)
    }

    func calendarDone() {
        step = afterCalendar
    }

    func notificationsDone() {
        step = .pro
    }

    /// The calendar is offered once; whoever has answered goes straight on.
    private func afterGroup(_ environment: AppEnvironment) -> Step {
        environment.calendar.hasAsked ? afterCalendar : .calendar
    }

    private var afterCalendar: Step {
        asksNotifications ? .notifications : .pro
    }

    func finish(_ session: Session) {
        if let saved { session.adopt(saved) }
    }

    private func attempt(_ action: () async throws -> Void) async {
        isBusy = true
        error = nil
        defer { isBusy = false }
        do {
            try await action()
        } catch let failure as APIError where failure.limitCode != nil {
            error = String(localized: "Free includes one group of up to 3 people. Pro lifts the limit.")
        } catch {
            self.error = error.userMessage
        }
    }
}
