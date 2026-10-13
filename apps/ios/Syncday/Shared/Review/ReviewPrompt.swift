import StoreKit
import SyncdayCore
import SwiftUI

extension View {
    /// Asks for a rating, rarely, right after a day where everything got done.
    func reviewPrompt(dayComplete: Bool, today: LocalDate) -> some View {
        modifier(ReviewPrompt(dayComplete: dayComplete, today: today))
    }
}

private struct ReviewPrompt: ViewModifier {
    @Environment(\.requestReview) private var requestReview
    @AppStorage("review.prompt") private var stored = ""
    let dayComplete: Bool
    let today: LocalDate

    func body(content: Content) -> some View {
        content
            .onAppear {
                var state = self.state
                if state.firstSeen == nil {
                    state.firstSeen = .now
                    save(state)
                }
            }
            .onChange(of: dayComplete) { wasComplete, isComplete in
                if !wasComplete, isComplete { goodDay() }
            }
    }

    private var state: ReviewPromptState {
        (try? JSONDecoder().decode(ReviewPromptState.self, from: Data(stored.utf8))) ?? ReviewPromptState()
    }

    private func save(_ state: ReviewPromptState) {
        if let data = try? JSONEncoder().encode(state) { stored = String(decoding: data, as: UTF8.self) }
    }

    private func goodDay() {
        #if DEBUG
        if DemoMode.isOn { return }
        #endif
        var state = self.state
        state.recordGoodDay(today)
        let version = Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? ""
        let ask = state.shouldAsk(now: .now, version: version)
        if ask { state.asked(now: .now, version: version) }
        save(state)
        guard ask else { return }
        Task {
            // Once the day's celebration has had its moment.
            try? await Task.sleep(for: .seconds(2))
            requestReview()
        }
    }
}
