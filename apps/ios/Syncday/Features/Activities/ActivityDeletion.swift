import SyncdayCore
import SyncdayData
import SwiftUI

extension View {
    /// Asks before deleting whichever activity `request` names. Deleting an
    /// activity takes every plan built on it, on every day, so the alert says
    /// how many before anything goes.
    func confirmsActivityDeletion(_ request: Binding<Activity?>) -> some View {
        modifier(ActivityDeletion(request: request))
    }
}

private struct ActivityDeletion: ViewModifier {
    struct Prompt {
        let activity: Activity
        let uses: Int

        var title: String { String(localized: "Delete \(activity.name)?") }

        var message: String {
            switch uses {
            case 0: String(localized: "It is not used in any plan.")
            case 1: String(localized: "It is used in 1 plan. Deleting it removes that plan from every day it appears on. This cannot be undone.")
            default: String(localized: "It is used in \(uses) plans. Deleting it removes them from every day they appear on. This cannot be undone.")
            }
        }

        var confirmLabel: String { uses == 0 ? String(localized: "Delete") : String(localized: "Delete with plans") }
    }

    @Environment(AppEnvironment.self) private var environment
    @Binding var request: Activity?
    @State private var prompt: Prompt?
    @State private var deletions = 0

    func body(content: Content) -> some View {
        content
            .task(id: request?.id) {
                guard let activity = request else { return }
                guard let uses = try? await ActivityRepository(environment.database).usage(activity.id) else {
                    request = nil
                    return
                }
                prompt = Prompt(activity: activity, uses: uses)
            }
            .alert(prompt?.title ?? "", isPresented: isPresented, presenting: prompt) { prompt in
                Button("Cancel", role: .cancel) {}
                Button(prompt.confirmLabel, role: .destructive) { delete(prompt.activity) }
            } message: { prompt in
                Text(prompt.message)
            }
            .sensoryFeedback(.success, trigger: deletions)
    }

    private var isPresented: Binding<Bool> {
        Binding(
            get: { prompt != nil },
            set: { shown in
                guard !shown else { return }
                prompt = nil
                request = nil
            }
        )
    }

    private func delete(_ activity: Activity) {
        let repository = ActivityRepository(environment.database)
        Task {
            guard (try? await repository.delete(activity.id)) != nil else { return }
            deletions += 1
        }
    }
}
