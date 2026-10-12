import SyncdayCore
import SyncdayData
import SyncdayUI
import SwiftUI

/// Shows what the invitation is for and joins only when the person says so: a
/// link can reach the wrong person, or be opened by another app on their behalf.
struct InviteJoin: View {
    private enum Status: Equatable {
        case loading
        case asking(InvitePreview)
        case joining(InvitePreview)
        case joined(group: String)
        case failed(reason: String)
    }

    @Environment(AppEnvironment.self) private var environment
    @Environment(SyncCoordinator.self) private var sync
    @Environment(\.dismiss) private var dismiss
    @Environment(\.theme) private var theme
    let token: String
    @State private var status = Status.loading

    var body: some View {
        VStack(spacing: Spacing.xl) {
            Spacer()
            InviteSymbol(status: symbol)
            VStack(spacing: Spacing.sm) {
                Text(headline).textVariant(.title).foregroundStyle(theme.text).multilineTextAlignment(.center)
                if let detail {
                    Text(detail).textVariant(.callout).foregroundStyle(detailColor).multilineTextAlignment(.center)
                }
            }
            Spacer()
            actions
        }
        .padding(.horizontal, Spacing.gutter)
        .padding(.bottom, Spacing.xl)
        .frame(maxWidth: .infinity)
        .background(theme.bg)
        .animation(.snappy, value: status)
        .sensoryFeedback(trigger: status) { _, next in
            switch next {
            case .joined: .success
            case .failed: .error
            default: nil
            }
        }
        .task { await inspect() }
    }

    @ViewBuilder
    private var actions: some View {
        switch status {
        case .loading:
            EmptyView()
        case .asking(let preview), .joining(let preview):
            VStack(spacing: Spacing.sm) {
                FilledButton("Join", isBusy: status == .joining(preview)) { join(preview) }
                TextLink("Not now", emphasis: .quiet) { dismiss() }.disabled(status == .joining(preview))
            }
            .transition(.opacity)
        case .joined, .failed:
            FilledButton("Done") { dismiss() }.transition(.opacity)
        }
    }

    private var symbol: InviteSymbol.Status {
        switch status {
        case .loading: .loading
        case .asking, .joining: .asking
        case .joined: .joined
        case .failed: .failed
        }
    }

    private var headline: String {
        switch status {
        case .loading: String(localized: "Opening the invitation…")
        case .asking(let preview), .joining(let preview): String(localized: "Join \(preview.groupName)?")
        case .joined(let group): String(localized: "You have joined \(group).")
        case .failed: String(localized: "This invitation can't be used. It may have expired or been cancelled.")
        }
    }

    private var detail: String? {
        switch status {
        case .asking(let preview), .joining(let preview): preview.summary
        case .failed(let reason): reason
        case .loading, .joined: nil
        }
    }

    private var detailColor: Color {
        if case .failed = status { theme.danger } else { theme.textSecondary }
    }

    /// Once per token: the preview spends nothing, but it need not be asked twice.
    private func inspect() async {
        guard status == .loading else { return }
        do {
            status = .asking(try await InviteEndpoints(api: environment.api).inspect(token: token))
        } catch {
            status = .failed(reason: error.userMessage)
        }
    }

    private func join(_ preview: InvitePreview) {
        guard status == .asking(preview) else { return }
        status = .joining(preview)
        Task {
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
}

private extension InvitePreview {
    /// "Invited by Jana · 4 people"
    var summary: String {
        let people = memberCount == 1 ? String(localized: "1 person") : String(localized: "\(memberCount) people")
        guard let invitedByName, !invitedByName.isEmpty else { return people }
        return "\(String(localized: "Invited by \(invitedByName)")) · \(people)"
    }
}
