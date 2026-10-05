import SyncdayCore
import SyncdayData
import Foundation
import Observation

/// The new group as it is being filled in. A new kind brings its own sensible
/// rules; the person can still change them after.
@Observable
final class NewGroupForm {
    /// More than a handful of addresses is easier to send from the group once it exists.
    static let inlineInvites = 5

    private(set) var kind: GroupKind
    var name = ""
    var policy: EventPolicy
    var emails = [EmailDraft()]
    var practice: Bool
    private(set) var busy = false
    var error: String?

    init(kind: GroupKind) {
        self.kind = kind
        policy = kind.defaultPolicy
        practice = kind.startsWithPractice
    }

    func setKind(_ next: GroupKind) {
        kind = next
        policy = next.defaultPolicy
        practice = next.startsWithPractice
    }

    var trimmedName: String { name.trimmingCharacters(in: .whitespacesAndNewlines) }
    var valid: [String] { emails.map(\.trimmed).filter(isEmail) }
    var canCreate: Bool { !trimmedName.isEmpty && !busy }

    /// Seats left beside the owner under the owner's plan, capped for the form.
    func seats(maxPeople: Int) -> Int { min(Self.inlineInvites, maxPeople - 1) }

    enum Outcome {
        case created(Id)
        case limitReached
        case failed
    }

    func create(_ environment: AppEnvironment) async -> Outcome {
        busy = true
        error = nil
        do {
            let setup = GroupSetup(name: trimmedName, policy: policy, emails: valid, practice: kind == .group && practice)
            let service = GroupSetupService(groups: environment.groupEndpoints, database: environment.database)
            let group = try await service.create(setup, startDate: today(in: .current)) { invite in
                await ShareSheet.present(invite)
            }
            await environment.sync.syncNow()
            return .created(group.id)
        } catch {
            busy = false
            if error.isLimit { return .limitReached }
            self.error = error.userMessage
            return .failed
        }
    }
}

/// One address line; the id keeps a row's identity while lines come and go.
struct EmailDraft: Identifiable, Hashable {
    let id = UUID()
    var text = ""

    var trimmed: String { text.trimmingCharacters(in: .whitespacesAndNewlines) }
    var isValid: Bool { isEmail(trimmed) }
}
