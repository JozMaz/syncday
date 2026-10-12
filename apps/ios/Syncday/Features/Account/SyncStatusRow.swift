import SyncdayData
import SyncdayUI
import SwiftUI

/// How the last sync went; a failed one can be tried again from here.
struct SyncStatusRow: View {
    @Environment(SyncCoordinator.self) private var sync
    @Environment(\.theme) private var theme

    private var canRetry: Bool {
        guard !sync.isRunning else { return false }
        switch sync.outcome {
        case .offline?, .failed?: return true
        default: return false
        }
    }

    private var status: String {
        if sync.isRunning { return String(localized: "Syncing…") }
        switch sync.outcome {
        case .synced(let pushed, let pulled, let rejected)?:
            // A refused change reverts on the next pull, so saying nothing would
            // look like the edit simply did not take.
            return rejected > 0
                ? String(localized: "\(rejected) changes were not yours to make")
                : String(localized: "Sent \(pushed), received \(pulled)")
        case .offline?: return String(localized: "Offline — will retry")
        case .signedOut?: return String(localized: "Signed out")
        // What broke inside says nothing useful to the person.
        case .failed?: return String(localized: "Couldn't sync — tap to retry")
        case .skipped?, nil: return String(localized: "Up to date")
        }
    }

    var body: some View {
        ActionRow("Sync", showsChevron: canRetry) {
            Task { await sync.syncNow() }
        } trailing: {
            HStack(spacing: Spacing.xs) {
                if sync.isRunning {
                    Image(systemName: "arrow.triangle.2.circlepath")
                        .symbolEffect(.rotate, options: .repeat(.continuous))
                        .transition(.opacity)
                }
                Text(status).lineLimit(1)
            }
            .animation(.default, value: sync.isRunning)
        }
        .disabled(!canRetry)
    }
}
