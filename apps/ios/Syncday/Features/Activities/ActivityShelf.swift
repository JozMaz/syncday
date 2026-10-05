import SyncdayCore

/// One run of the library that is ordered on its own: the personal activities,
/// or one group's. Pickers only ever offer one shelf at a time, so a drag never
/// needs to cross from one into another.
struct ActivityShelf: Identifiable {
    let groupId: Id?
    var activities: [Activity]

    var id: String { groupId ?? "personal" }

    /// Personal first, then each group by `groupOrder`, each keeping the stored order.
    static func shelves(_ activities: [Activity], groupOrder: (Id, Id) -> Bool) -> [ActivityShelf] {
        let byGroup = Dictionary(grouping: activities, by: \.groupId)
        let personal = byGroup[nil].map { [ActivityShelf(groupId: nil, activities: $0)] } ?? []
        let groups = byGroup.keys.compactMap(\.self).sorted(by: groupOrder).map { groupId in
            ActivityShelf(groupId: groupId, activities: byGroup[groupId] ?? [])
        }
        return personal + groups
    }
}
