import SwiftUI

extension View {
    /// Presents whatever the router asks for over the tabs.
    func sheetHost(_ router: Router) -> some View {
        modifier(SheetHost(router: router))
    }
}

private struct SheetHost: ViewModifier {
    @Bindable var router: Router

    func body(content: Content) -> some View {
        content.sheet(item: $router.sheet) { sheet in
            SheetContent(sheet: sheet)
        }
    }
}

private struct SheetContent: View {
    let sheet: Sheet

    var body: some View {
        switch sheet {
        case .newEvent(let seed): EventEditorScreen(mode: .new(seed))
        case .event(let ruleId, let date): EventDetailScreen(ruleId: ruleId, date: date)
        case .editEvent(let ruleId, let date): EventEditorScreen(mode: .edit(ruleId: ruleId, date: date))
        case .newActivity: ActivityEditorScreen(activityId: nil)
        case .activity(let id): ActivityEditorScreen(activityId: id)
        case .newHabit(let groupId): HabitEditorScreen(habitId: nil, groupId: groupId)
        case .habit(let id): HabitEditorScreen(habitId: id)
        case .paywall(let feature): PaywallScreen(feature: feature)
        case .fillGap(let seed): FillGapScreen(seed: seed)
        case .focus(let seed): FocusScreen(seed: seed)
        case .team(let id): TeamScreen(teamId: id)
        case .accountType: AccountTypeSettingScreen()
        case .invite(let token): InviteScreen(token: token)
        case .resetPassword(let token): ResetPasswordScreen(token: token)
        case .verifyEmail(let token): VerifyEmailScreen(token: token)
        case .changeEmail(let token): ConfirmEmailChangeScreen(token: token)
        case .saveTemplate(let date): SaveTemplateScreen(date: date)
        case .templates(let date): TemplatesScreen(date: date)
        }
    }
}
