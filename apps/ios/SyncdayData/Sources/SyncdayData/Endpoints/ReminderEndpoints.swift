import SyncdayCore
import Foundation

/// Hands the device's upcoming reminders to the server, which sends each as a
/// push at its time. A push replaces the previous one in its slot, which a
/// notification scheduled on the phone cannot do.
public struct ReminderEndpoints: Sendable {
    private let api: APIClient

    public init(api: APIClient) {
        self.api = api
    }

    /// Only notifications with a slot are sent; the rest stay on the phone.
    public func upload(_ notes: [PlannedNotification], token: String, deviceId: String) async throws {
        let body = ReminderPlanBody(token: token, deviceId: deviceId, reminders: notes.compactMap(RemoteReminder.init))
        try await api.send(.put, "/v1/me/reminders", body: body)
    }
}

struct ReminderPlanBody: Encodable, Sendable {
    var token: String
    var deviceId: String
    var reminders: [RemoteReminder]
}

struct RemoteReminder: Encodable, Sendable {
    var fireAt: Int64
    var slot: String
    var thread: String
    var category: String?
    var title: String
    var body: String
    /// The same keys a local notification carries, so a tap is handled alike.
    var data: [String: String]

    init?(_ note: PlannedNotification) {
        guard let slot = note.slot else { return nil }
        fireAt = Int64((note.fireAt.timeIntervalSince1970 * 1000).rounded())
        self.slot = slot
        thread = note.kind.rawValue
        category = note.categoryId
        title = note.title
        body = note.body
        data = note.data.merging(["kind": note.kind.rawValue]) { current, _ in current }
    }
}
