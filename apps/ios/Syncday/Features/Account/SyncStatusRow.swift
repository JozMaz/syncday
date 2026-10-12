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
        case .synced(_, _, let rejected)? where rejected > 0:
            // A refused change reverts on the next pull, so saying nothing would
            // look like the edit simply did not take.
            return rejected == 1
                ? String(localized: "1 change wasn't allowed and was undone")
                : String(localized: "\(rejected) changes weren't allowed and were undone")
        case .offline?: return String(localized: "Offline — will retry")
        case .signedOut?: return String(localized: "Signed out")
        // What broke inside says nothing useful to the person.
        case .failed?: return String(localized: "Couldn't sync — tap to retry")
        case .synced?, .skipped?, nil: return String(localized: "Up to date")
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
