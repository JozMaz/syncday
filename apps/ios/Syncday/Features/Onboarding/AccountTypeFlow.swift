import SyncdayCore
import SyncdayData
import SwiftUI

/// Shown once after the profile step, including to accounts from before it
/// existed: the type, then a first group for the types built around others,
/// the calendar and notifications while iOS has not asked about them, then
/// what Pro adds.
struct AccountTypeFlow: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Session.self) private var session
    @Environment(Entitlements.self) private var entitlements
    @State private var flow: AccountTypeFlowModel

    init(type: AccountType?) {
        _flow = State(initialValue: AccountTypeFlowModel(type: type))
    }

    var body: some View {
        @Bindable var flow = flow
        ZStack {
            switch flow.step {
            case .type:
                AccountTypeStep(selection: $flow.type, isBusy: flow.isBusy, error: flow.error) {
                    Task { await flow.chooseType(environment) }
                }
                .transition(.push(from: .trailing))
            case .group:
                GroupSetupStep(type: flow.type, isBusy: flow.isBusy, error: flow.error) { setup in
                    Task { await flow.createGroup(setup, environment) }
                } onSkip: {
                    flow.skipGroup(environment)
                }
                .transition(.push(from: .trailing))
            case .calendar:
                CalendarStep(type: flow.type) { flow.calendarDone() }
                    .transition(.push(from: .trailing))
            case .notifications:
                NotificationStep(type: flow.type) { flow.notificationsDone() }
                    .transition(.push(from: .trailing))
            case .pro:
                ProStep(type: flow.type) {
                    entitlements.pendingPaywall.request()
                    flow.finish(session)
                } onDone: {
                    flow.finish(session)
                }
                .transition(.push(from: .trailing))
            }
        }
        .task { flow.asksNotifications = await SystemPermission.notificationsUndecided() }
        .animation(.smooth, value: flow.step)
        .sensoryFeedback(.impact(weight: .light), trigger: flow.step)
    }
}
