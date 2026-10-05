import SyncdayData
import Observation

/// Runs the shared validation, then the request, and folds whatever the server
/// complains about back onto the same fields. The rules live in SyncdayCore and run
/// on both sides, so a field the form highlights is a field the server rejected.
@Observable
final class ValidatedForm<Field: Hashable & RawRepresentable<String>> {
    private(set) var errors: [Field: String] = [:]
    var message: String?
    private(set) var isBusy = false

    /// Clearing as they type stops a message lingering over a field they fixed.
    func edited(_ field: Field) {
        errors[field] = nil
    }

    func run(_ found: [Field: String], submit: () async throws -> Void) async {
        errors = found
        message = nil
        guard found.isEmpty else { return }

        isBusy = true
        defer { isBusy = false }
        do {
            try await submit()
        } catch let error as APIError where !error.fields.isEmpty {
            errors = error.fields.reduce(into: [:]) { result, entry in
                if let field = Field(rawValue: entry.key) { result[field] = entry.value }
            }
            if errors.isEmpty { message = error.fields.values.first }
        } catch {
            message = error.userMessage
        }
    }
}
