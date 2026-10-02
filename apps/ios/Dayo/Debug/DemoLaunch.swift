import DayoCore
import DayoData
import SwiftUI

extension MainTab {
    /// The tab the app opens on; demo mode can ask for another.
    static var launch: MainTab {
        #if DEBUG
        DemoMode.isOn ? DemoMode.tab ?? .today : .today
        #else
        .today
        #endif
    }
}

extension View {
    /// Demo mode opens the sheet named in `DAYO_DEMO_SHEET` once the tabs are up.
    func demoLaunch() -> some View {
        #if DEBUG
        modifier(DemoSheetOnLaunch())
        #else
        self
        #endif
    }

    /// Demo mode pushes the group named in `DAYO_DEMO_GROUP`. Attach inside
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
        content.task {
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
            guard DemoMode.isOn, !pushed, let wanted = DemoMode.group,
                  let summary = directory.groups.first(where: { $0.group.name == wanted.name }) else { return }
            pushed = true
            showGroupRoute(.group(summary.id))
        }
    }
}
#endif
