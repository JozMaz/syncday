#if DEBUG
import SyncdayCore
import Foundation
import GRDB

/// The sample groups as the server would mirror them: the groups, everyone in
/// them and their profiles, written straight into the local mirror.
struct DemoCrew {
    let viewerId: Id
    let groups: [SampleGroup: Id]
    /// Everyone but the viewer, per group.
    let others: [SampleGroup: [Id]]
    let owners: [SampleGroup: Id]

    static func mirror(_ db: Database, viewer: Account) throws -> DemoCrew {
        let now = timestamp()
        try viewer.profile.with(updatedAt: now).upsert(db)
        var groups: [SampleGroup: Id] = [:]
        var others: [SampleGroup: [Id]] = [:]
        var owners: [SampleGroup: Id] = [:]

        for sample in SampleGroup.allCases {
            let setup = DemoGroupSetup.of(sample)
            let groupId = demoGroupId(colour: setup.colour)
            var people: [(Id, GroupRole)] = [(viewer.id, setup.viewerRole)]
            for person in setup.people {
                let name = samplePerson(person.firstName, person.lastName)
                let profile = Profile(
                    id: newId(), email: "\(person.firstName.lowercased())@example.com", firstName: name.first,
                    lastName: name.last, color: person.color, updatedAt: now
                )
                try profile.upsert(db)
                people.append((profile.id, person.role))
            }
            let ownerId = people.first { $0.1 == .owner }?.0 ?? viewer.id
            try ScheduleGroup(
                id: groupId, name: sample.name, ownerId: ownerId, eventPolicy: setup.policy, ownerPlan: viewer.plan,
                workFrom: setup.workHours?.from, workTo: setup.workHours?.to, createdAt: now, updatedAt: now
            ).upsert(db)
            for (userId, role) in people {
                try GroupMember(
                    id: newId(), groupId: groupId, userId: userId, role: role, shareBusy: true, createdAt: now, updatedAt: now
                ).upsert(db)
            }
            groups[sample] = groupId
            others[sample] = people.dropFirst().map(\.0)
            owners[sample] = ownerId
        }
        return DemoCrew(viewerId: viewer.id, groups: groups, others: others, owners: owners)
    }

    /// People the group lets add events, to sign its events with.
    func authors(_ sample: SampleGroup) -> [Id] {
        let owner = owners[sample] ?? viewerId
        switch DemoGroupSetup.of(sample).policy {
        case .owner: return [owner]
        case .editors: return [owner, viewerId]
        case .everyone: return [viewerId] + (others[sample] ?? [])
        }
    }
}

/// A fresh id that `groupColour(id:)` turns into the wanted colour.
private func demoGroupId(colour: ColorKey) -> Id {
    while true {
        let id = newId()
        if groupColour(id: id) == colour { return id }
    }
}

private extension Profile {
    func with(updatedAt: Timestamp) -> Profile {
        var copy = self
        copy.updatedAt = updatedAt
        return copy
    }
}
#endif
