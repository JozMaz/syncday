import SyncdayCore
import SyncdayData
import SwiftUI

extension AppTab {
    /// The tab the app opens on; demo mode can ask for another.
    static var launch: AppTab {
        #if DEBUG
        DemoMode.isOn ? DemoMode.tab ?? .today : .today
        #else
        .today
        #endif
    }
}

extension View {
    /// Demo mode opens the sheet named in `SYNCDAY_DEMO_SHEET` once the tabs are up,
    /// and hides the status bar when `SYNCDAY_DEMO_STATUSBAR` is `hidden`.
    func demoLaunch() -> some View {
        #if DEBUG
        modifier(DemoSheetOnLaunch())
        #else
        self
        #endif
    }

    /// Demo mode pushes the profile page when `SYNCDAY_DEMO_PUSH` is `profile`,
    /// the change of email when it is `changeEmail`, or the feedback form for `feedback`.
    func demoProfilePush() -> some View {
        #if DEBUG
        modifier(DemoProfilePush())
        #else
        self
        #endif
    }

    /// Demo mode pushes the group named in `SYNCDAY_DEMO_GROUP`, or the new group
    /// form for `SYNCDAY_DEMO_PUSH=newGroup[:kind]`. Attach inside
    /// the stack's `.groupDestinations()`.
    func demoGroupPush() -> some View {
        #if DEBUG
        modifier(DemoGroupPush())
        #else
        self
        #endif
    }
}

#if DEBUG
private struct DemoSheetOnLaunch: ViewModifier {
    @Environment(AppEnvironment.self) private var environment

    func body(content: Content) -> some View {
        content.statusBarHidden(DemoMode.isOn && DemoMode.value("SYNCDAY_DEMO_STATUSBAR") == "hidden").task {
            guard DemoMode.isOn, let name = DemoMode.sheet else { return }
            try? await Task.sleep(for: .milliseconds(600))
            if let sheet = try? await DemoSheet.resolve(name, environment.database) {
                environment.router.present(sheet)
            }
        }
    }
}

private struct DemoGroupPush: ViewModifier {
    @Environment(Directory.self) private var directory
    @Environment(\.showGroupRoute) private var showGroupRoute
    @State private var pushed = false

    func body(content: Content) -> some View {
        content.onChange(of: directory.groups.map(\.id), initial: true) {
            if DemoMode.isOn, !pushed, let push = DemoMode.push, push.hasPrefix("newGroup") {
                pushed = true
                return showGroupRoute(.newGroup(GroupKind(rawValue: String(push.dropFirst("newGroup:".count)))))
            }
            guard DemoMode.isOn, !pushed, let wanted = DemoMode.group,
                  let summary = directory.groups.first(where: { $0.group.name == wanted.name }) else { return }
            pushed = true
            showGroupRoute(.group(summary.id))
        }
    }
}
private struct DemoProfilePush: ViewModifier {
    @State private var isShown = false

    func body(content: Content) -> some View {
        content
            .navigationDestination(isPresented: $isShown) {
                switch DemoMode.push {
                case "changeEmail": ChangeEmailScreen()
                case "feedback": FeedbackScreen()
                default: ProfileScreen()
                }
            }
            .task { isShown = DemoMode.isOn && ["profile", "changeEmail", "feedback"].contains(DemoMode.push) }
    }
}
#endif
