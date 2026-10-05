import SyncdayCore
import SyncdayData
import Observation

/// One day of who is busy when, fetched from the server.
@Observable
final class AvailabilityModel {
    private(set) var members: [MemberAvailability] = []
    private(set) var loading = true
    /// The group's owner is not on Pro, so the server will not answer.
    private(set) var locked = false
    private(set) var error: String?

    func load(groupId: Id, date: LocalDate, _ endpoints: TeamEndpoints) async {
        loading = true
        error = nil
        defer { loading = false }
        do {
            members = try await endpoints.availability(groupId: groupId, date: date).members
        } catch is CancellationError {
        } catch {
            if error.isLimit { locked = true } else { self.error = error.userMessage }
        }
    }
}
