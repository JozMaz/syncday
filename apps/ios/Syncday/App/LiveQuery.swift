import SyncdayData
import GRDB
import SwiftUI

extension View {
    /// Keeps `value` in step with the local store for as long as the view is on
    /// screen, restarting whenever `id` changes.
    func live<T: Sendable>(
        _ value: Binding<T>, id: some Equatable = 0, _ fetch: @escaping @Sendable (Database) throws -> T
    ) -> some View {
        modifier(LiveQuery(value: value, id: id, fetch: fetch))
    }
}

private struct LiveQuery<T: Sendable, ID: Equatable>: ViewModifier {
    @Environment(AppEnvironment.self) private var environment
    let value: Binding<T>
    let id: ID
    let fetch: @Sendable (Database) throws -> T

    func body(content: Content) -> some View {
        content.task(id: id) {
            do {
                for try await next in environment.database.values(fetch) { value.wrappedValue = next }
            } catch {}
        }
    }
}
