import SyncdayCore

/// The last plan the app knew for sure, so a relaunch without a network does
/// not briefly lock away what the person paid for.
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
}
