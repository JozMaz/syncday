import SyncdayCore
import SyncdayUI
import SwiftUI

/// All, Personal and each group. Only there once there is something to switch between.
struct ScopeSwitcher: View {
    @Environment(Directory.self) private var directory
    @AppStorage(TodayScope.storageKey) private var stored = ""
    let scope: Scope

    var body: some View {
        if !directory.groups.isEmpty {
            ScrollView(.horizontal) {
                HStack(spacing: Spacing.sm) {
                    ScopeChip(Text("All"), symbol: "square.stack.fill", selected: scope == .all) { stored = Scope.all.rawValue }
                    ScopeChip(Text("Personal"), symbol: "person.fill", selected: scope == .personal) {
                        stored = Scope.personal.rawValue
                    }
                    ForEach(directory.groups) { summary in
                        ScopeChip(Text(verbatim: summary.group.name), groupId: summary.id, selected: scope == .group(summary.id)) {
                            stored = summary.id
                        }
                    }
                }
            }
            .scrollIndicators(.hidden)
            .contentMargins(.horizontal, Spacing.lg, for: .scrollContent)
            .padding(.horizontal, -Spacing.lg)
            .sensoryFeedback(.selection, trigger: scope)
        }
    }
}
