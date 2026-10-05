import SyncdayCore
import SyncdayData
import SwiftUI
import UserNotifications

extension View {
    /// Turns an announcement that just arrived by sync into a notification.
    func announcementAlerts() -> some View {
        modifier(AnnouncementAlerts())
    }
}

/// The first run only records where things stand, so old notes never ring. A
/// device registered for push already hears about them from the server.
private struct AnnouncementAlerts: ViewModifier {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Directory.self) private var directory
    @AppStorage(SeenNotes.alertedUntilKey) private var alertedUntil: String?
    @State private var notes: [GroupNote] = []

    func body(content: Content) -> some View {
        content
            .live($notes) { db in try ClubQuery.notes(db) }
            .onChange(of: notes) { _, notes in ring(notes) }
    }

    private func ring(_ notes: [GroupNote]) {
        guard let newest = notes.first?.createdAt else { return }
        let since = alertedUntil
        alertedUntil = max(since ?? newest, newest)
        guard let since, !pushRegistered else { return }

        for note in notes where note.createdAt > since && !directory.isViewer(note.authorId) {
            let content = UNMutableNotificationContent()
            content.title = directory.group(note.groupId)?.group.name ?? String(localized: "Announcement")
            content.body = note.text
            content.threadIdentifier = "announcements"
            content.userInfo = ["kind": "note"]
            let request = UNNotificationRequest(identifier: "note:\(note.id)", content: content, trigger: nil)
            Task { try? await UNUserNotificationCenter.current().add(request) }
        }
    }

    private var pushRegistered: Bool {
        let storage = UserDefaultsStore(suiteName: AppEnvironment.appGroup)
        return PushTokenEndpoints(api: environment.api, storage: storage).registered != nil
    }
}
