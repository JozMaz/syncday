import SyncdayCore
import SyncdayData
import SyncdayUI
import GRDB
import SwiftUI

struct FocusSheet: View {
    @Environment(\.dismiss) private var dismiss
    @Environment(\.scenePhase) private var scenePhase
    @Environment(\.theme) private var theme
    @State private var controller: FocusController
    @State private var activity: Activity?
    let seed: FocusSeed?

    init(seed: FocusSeed?, controller: FocusController) {
        self.seed = seed
        _controller = State(initialValue: controller)
    }

    var body: some View {
        NavigationStack {
            PremiumGate(feature: .focus) {
                content
            } fallback: {
                FocusLocked(meta: FocusMeta(seed: seed, activity: activity))
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(theme.bg)
            .navigationTitle("Focus")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) {
                    Button("Close", systemImage: "chevron.down") { dismiss() }
                }
            }
        }
        .live($activity, id: seed?.activityId) { [activityId = seed?.activityId] db in
            try activityId.flatMap { try ActivityRepository.active().filter(key: $0).fetchOne(db) }
        }
        .onAppear { controller.catchUp() }
        .onChange(of: scenePhase) { _, phase in
            if phase == .active { controller.catchUp() }
        }
        .sensoryFeedback(trigger: controller.running == nil) { _, stopped in
            stopped ? .success : .impact(weight: .heavy)
        }
    }

    private var content: some View {
        let meta = FocusMeta(seed: seed, activity: activity)
        return Group {
            if let running = controller.running {
                FocusRunning(focus: running, controller: controller)
            } else {
                FocusStart(meta: meta) { controller.start(meta, config: $0) }
            }
        }
        .transition(.blurReplace)
        .animation(.smooth, value: controller.running == nil)
    }
}
