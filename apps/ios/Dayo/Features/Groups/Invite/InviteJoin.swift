import DayoCore
import DayoData
import DayoUI
import SwiftUI

/// Accepts the invitation as soon as it appears and says how it went.
struct InviteJoin: View {
    private enum Status: Equatable {
        case joining
        case joined(group: String)
        case failed(reason: String)
    }

    @Environment(AppEnvironment.self) private var environment
    @Environment(SyncCoordinator.self) private var sync
    @Environment(\.dismiss) private var dismiss
    @Environment(\.theme) private var theme
    let token: String
    @State private var status = Status.joining

    var body: some View {
        VStack(spacing: Spacing.xl) {
            Spacer()
            symbol
            VStack(spacing: Spacing.sm) {
                Text(headline).textVariant(.title).foregroundStyle(theme.text).multilineTextAlignment(.center)
                if case .failed(let reason) = status {
                    Text(reason).textVariant(.callout).foregroundStyle(theme.danger).multilineTextAlignment(.center)
                }
            }
            Spacer()
            if status != .joining {
                FilledButton("Done") { dismiss() }.transition(.opacity)
            }
        }
        .padding(.horizontal, Spacing.gutter)
        .padding(.bottom, Spacing.xl)
        .frame(maxWidth: .infinity)
        .background(theme.bg)
        .animation(.snappy, value: status)
        .sensoryFeedback(trigger: status) { _, next in
            switch next {
            case .joining: nil
            case .joined: .success
            case .failed: .error
            }
        }
        .task { await join() }
    }

    @ViewBuilder
    private var symbol: some View {
        switch status {
        case .joining:
            ProgressView().controlSize(.large).frame(height: 64)
        case .joined:
            Image(systemName: "person.2.badge.plus")
                .font(.system(size: 56))
                .foregroundStyle(theme.accent)
                .symbolEffect(.bounce, options: .nonRepeating)
        case .failed:
            Image(systemName: "exclamationmark.triangle.fill")
                .font(.system(size: 56))
                .foregroundStyle(theme.danger)
                .symbolEffect(.wiggle, options: .nonRepeating)
        }
    }

    private var headline: String {
        switch status {
        case .joining: String(localized: "Joining…")
        case .joined(let group): String(localized: "You have joined \(group).")
        case .failed: String(localized: "That invitation could not be used.")
        }
    }

    private func join() async {
        guard status == .joining else { return }
        do {
            let invite = try await InviteEndpoints(api: environment.api).accept(token: token)
            await sync.syncNow()
            status = .joined(group: invite.groupName)
        } catch {
            let reason = error.isLimit ? String(localized: "This group is full. Ask its owner to make room or upgrade.") : error.userMessage
            status = .failed(reason: reason)
        }
    }
}
