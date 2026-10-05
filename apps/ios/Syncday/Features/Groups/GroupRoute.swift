import SyncdayCore
import SwiftUI

/// The group screens pushed inside the Settings stack.
enum GroupRoute: Hashable {
    case group(Id)
    /// Nil starts with the kind that matches the account type.
    case newGroup(GroupKind?)
}

/// Pushes a group screen from inside List rows, where several links in one
/// row (the start tiles) or a link drawn as a card cannot be `NavigationLink`s:
/// List claims a row's link for the whole row and adds its own chevron.
struct ShowGroupRoute {
    fileprivate let push: (GroupRoute) -> Void

    func callAsFunction(_ route: GroupRoute) {
        push(route)
    }
}

extension EnvironmentValues {
    @Entry var showGroupRoute = ShowGroupRoute { _ in
        assertionFailure("Attach .groupDestinations() inside the NavigationStack that shows GroupsSection")
    }
}

extension View {
    /// Attach once to the root of the NavigationStack that shows `GroupsSection`,
    /// outside the List. Handles `NavigationLink(value: GroupRoute)` too.
    func groupDestinations() -> some View {
        modifier(GroupDestinations())
    }
}

private struct GroupDestinations: ViewModifier {
    @Environment(Router.self) private var router
    @State private var pushed: GroupRoute?

    func body(content: Content) -> some View {
        content
            .environment(\.showGroupRoute, ShowGroupRoute { pushed = $0 })
            .onChange(of: router.openGroup, initial: true) { _, groupId in
                guard let groupId else { return }
                pushed = .group(groupId)
                router.openGroup = nil
            }
            .navigationDestination(item: $pushed, destination: screen)
            .navigationDestination(for: GroupRoute.self, destination: screen)
    }

    @ViewBuilder
    private func screen(_ route: GroupRoute) -> some View {
        switch route {
        case .group(let id): GroupScreen(groupId: id)
        case .newGroup(let kind): NewGroupScreen(kind: kind)
        }
    }
}
