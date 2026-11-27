import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// A message to whoever makes Syncday. Only a confirmed address may send one,
/// so a question back always reaches the person who wrote.
struct FeedbackScreen: View {
    @Environment(AppEnvironment.self) private var environment
    @Environment(Session.self) private var session
    @State private var kind: FeedbackKind = .idea
    @State private var message = ""
    @State private var isBusy = false
    @State private var error: String?
    @State private var sent = false
    @SwiftUI.FocusState private var focused: Bool

    private var text: String { message.trimmingCharacters(in: .whitespacesAndNewlines) }
    private var canReply: Bool { session.account?.emailVerified == true }
    private var canSend: Bool { !text.isEmpty && canReply && !isBusy }

    var body: some View {
        Group {
            if sent {
                FeedbackThanks().transition(.opacity)
            } else {
                form
            }
        }
        .navigationTitle("Feedback")
        .navigationBarTitleDisplayMode(.inline)
        .animation(.snappy, value: sent)
        .animation(.snappy, value: error)
        .sensoryFeedback(.success, trigger: sent)
    }

    private var form: some View {
        Form {
            Section {
                Picker("Kind", selection: $kind) {
                    ForEach(FeedbackKind.allCases, id: \.self) { Text($0.title).tag($0) }
                }
                .pickerStyle(.segmented)
                .listRowBackground(Color.clear)
                .listRowInsets(EdgeInsets())
            }
            Section {
                TextField(text: $message, prompt: Text(kind.prompt), axis: .vertical) { Text("Message") }
                    .lineLimit(6...16)
                    .characterLimit(TextLimit.feedback, of: $message)
                    .focused($focused)
                    .accessibilityIdentifier("feedback-message")
            } footer: {
                VStack(alignment: .leading, spacing: Spacing.sm) {
                    FormError(message: error)
                    if canReply, let email = session.account?.email {
                        Text("We'll reply to \(email) if we have a question.")
                    } else {
                        Text("Confirm your email first, so we can reply to you.")
                    }
                }
            }
        }
        .themedForm()
        .toolbar {
            ToolbarItem(placement: .confirmationAction) {
                if isBusy {
                    ProgressView()
                } else {
                    Button("Send", action: send).disabled(!canSend)
                }
            }
        }
        .onAppear { focused = true }
    }

    private func send() {
        guard canSend else { return }
        let text = text
        let kind = kind
        Task {
            isBusy = true
            defer { isBusy = false }
            error = nil
            do {
                try await environment.feedback.send(kind: kind, message: text, context: .current)
                sent = true
            } catch {
                self.error = error.userMessage
            }
        }
    }
}

private struct FeedbackThanks: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(\.theme) private var theme

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: Spacing.md) {
                Image(systemName: "heart.fill")
                    .font(.system(size: 40, weight: .semibold))
                    .foregroundStyle(theme.accent)
                    .symbolEffect(.bounce, options: .nonRepeating)
                Text("Thank you!").textVariant(.title).foregroundStyle(theme.text)
                Text("Your message has arrived. We read every one, and they decide what comes next in Syncday.")
                    .textVariant(.body)
                    .foregroundStyle(theme.textSecondary)
                FilledButton("Done") { dismiss() }
                    .padding(.top, Spacing.sm)
            }
            .padding(.horizontal, Spacing.xl)
            .padding(.vertical, Spacing.lg)
        }
        .themedBackground()
    }
}
