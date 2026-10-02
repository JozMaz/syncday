#if DEBUG
import DayoData
import SwiftUI

/// Development builds only: fills the account with a believable fortnight to try the app on.
struct DeveloperSection: View {
    @Environment(AppEnvironment.self) private var environment
    @State private var isLoaded = false
    @State private var busy = false
    @State private var error: String?

    var body: some View {
        let loader = SampleDataLoader(environment: environment)
        Section {
            if isLoaded {
                Button("Remove sample data", role: .destructive) { run { try await loader.remove() } }
            } else {
                Button("Load sample data") { run { try await loader.load() } }
            }
        } header: {
            Text("Developer")
        } footer: {
            Text("A busy week across your own plans and three groups, two weeks of history and habits with streaks.")
        }
        .themedRows()
        .disabled(busy)
        .onAppear { isLoaded = loader.sample.isLoaded }
        .alert("Sample data", isPresented: Binding { error != nil } set: { if !$0 { error = nil } }) {
            Button("OK", role: .cancel) {}
        } message: {
            Text(error ?? "")
        }
    }

    private func run(_ work: @escaping () async throws -> Void) {
        busy = true
        Task {
            do {
                try await work()
            } catch {
                self.error = error.userMessage
            }
            isLoaded = SampleDataLoader(environment: environment).sample.isLoaded
            busy = false
        }
    }
}
#endif
