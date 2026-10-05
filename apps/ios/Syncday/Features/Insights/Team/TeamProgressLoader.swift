import SyncdayCore
import SyncdayData
import SwiftUI

extension View {
    /// Fetches planned against done per member for each group, again whenever
    /// the groups or the range change. A group that fails to load shows nothing.
    func teamProgress(_ value: Binding<[Id: [MemberProgressCounts]]>, groups: [Id], range: DateRange) -> some View {
        modifier(TeamProgressLoader(value: value, key: Key(groups: groups, range: range)))
    }
}

private struct Key: Equatable {
    let groups: [Id]
    let range: DateRange
}

private struct TeamProgressLoader: ViewModifier {
    @Environment(AppEnvironment.self) private var environment
    let value: Binding<[Id: [MemberProgressCounts]]>
    let key: Key

    func body(content: Content) -> some View {
        content.task(id: key) {
            let endpoints = TeamEndpoints(api: environment.api)
            let range = key.range
            let loaded = await withTaskGroup(of: (Id, [MemberProgressCounts]).self) { group in
                for groupId in key.groups {
                    group.addTask {
                        let members = try? await endpoints.progress(groupId: groupId, from: range.from, to: range.to).members
                        return (groupId, members ?? [])
                    }
                }
                var loaded: [Id: [MemberProgressCounts]] = [:]
                for await (groupId, members) in group { loaded[groupId] = members }
                return loaded
            }
            if !Task.isCancelled { value.wrappedValue = loaded }
        }
    }
}
