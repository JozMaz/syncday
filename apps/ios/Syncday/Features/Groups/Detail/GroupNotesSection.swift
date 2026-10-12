import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// Announcements to everyone in the group. Posting is a Pro group feature for
/// whoever may add events; without either, the section only shows what is there.
struct GroupNotesSection: View {
    static let shown = 3

    @Environment(AppEnvironment.self) private var environment
    @Environment(Directory.self) private var directory
    @Environment(\.theme) private var theme
    let summary: GroupSummary
    let notes: [GroupNote]
    @State private var draft = ""
    @State private var posted = 0

    private var canPost: Bool { summary.group.ownerPlan == .pro && canWriteEvents(summary.access) }

    var body: some View {
        if canPost || !notes.isEmpty {
            Section {
                ForEach(notes) { note in
                    VStack(alignment: .leading, spacing: Spacing.xs) {
                        Text(note.text).textVariant(.body).foregroundStyle(theme.text)
                        Text(byline(note)).textVariant(.caption).foregroundStyle(theme.textTertiary)
                    }
                }
                if canPost { composer }
            } header: {
                Text("Announcements")
            } footer: {
                if canPost { Text("Everyone in the group gets it as a notification.") }
            }
            .themedRows()
        }
    }

    private var composer: some View {
        let text = draft.trimmingCharacters(in: .whitespacesAndNewlines)
        return HStack(alignment: .bottom, spacing: Spacing.sm) {
            TextField("Write to everyone in the group…", text: $draft, axis: .vertical)
                .lineLimit(1...5)
                .characterLimit(TextLimit.noteText, of: $draft)
            Button { post(text) } label: {
                Text("Post").textVariant(.headline).foregroundStyle(text.isEmpty ? theme.textTertiary : theme.accentText)
            }
            .disabled(text.isEmpty)
            .buttonStyle(.pressable)
            .sensoryFeedback(.impact(weight: .medium), trigger: posted)
        }
    }

    private func post(_ text: String) {
        draft = ""
        posted += 1
        let groupId = summary.id
        Task { try? await ClubRepository(environment.database).post(groupId, text: text) }
    }

    private func byline(_ note: GroupNote) -> String {
        let date = parseInstant(note.createdAt)?.formatted(.dateTime.month(.abbreviated).day()) ?? ""
        return "\(directory.name(of: note.authorId)) · \(date)"
    }
}
