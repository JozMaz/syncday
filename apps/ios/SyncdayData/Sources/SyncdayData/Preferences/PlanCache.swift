import SyncdayCore

/// The signed-in account's plan as the app last knew it, for the widgets,
/// which cannot ask the store or the server themselves.
public struct PlanCache: Sendable {
    static let key = "entitlement.plan"
    private let storage: any KeyValueStore

    public init(_ storage: any KeyValueStore) {
        self.storage = storage
    }

    public func read() -> Plan? {
        storage.string(forKey: Self.key).flatMap(Plan.init(rawValue:))
    }

    public func write(_ plan: Plan) {
        storage.set(plan.rawValue, forKey: Self.key)
    }

    public func clear() {
        storage.set(nil as String?, forKey: Self.key)
    }
}
