/// The slice of a synced row that last-write-wins merging reads.
public protocol SyncRow {
    var id: Id { get }
    var updatedAt: Timestamp { get }
    var deletedAt: Timestamp? { get }
}

extension Activity: SyncRow {}
extension ScheduleRule: SyncRow {}
extension OccurrenceOverride: SyncRow {}
extension OccurrenceMark: SyncRow {}
extension ChecklistItem: SyncRow {}
extension Reminder: SyncRow {}
extension ScheduleGroup: SyncRow {}
extension GroupMember: SyncRow {}
extension EventResponse: SyncRow {}
extension GroupNote: SyncRow {}

public enum SyncStatus: String, CaseIterable, Codable, Hashable, Sendable {
    case pending, synced
}

/// A locally stored row that remembers whether the server has seen it.
public protocol SyncTracked {
    var syncStatus: SyncStatus { get }
}

public enum MergeDecision: String, Hashable, Sendable {
    case apply, skip
}

/// Last-write-wins per row. A tie resolves to `skip` so an unchanged pull never
/// clobbers a local edit that happens to share a timestamp.
public func resolveIncoming(_ local: (any SyncRow)?, _ incoming: some SyncRow) -> MergeDecision {
    guard let local else { return .apply }
    return incoming.updatedAt > local.updatedAt ? .apply : .skip
}

public struct MergePlan<Row: SyncRow> {
    public var apply: [Row]
    public var skipped: [Row]

    public init(apply: [Row] = [], skipped: [Row] = []) {
        self.apply = apply
        self.skipped = skipped
    }
}

extension MergePlan: Equatable where Row: Equatable {}
extension MergePlan: Sendable where Row: Sendable {}

public func planMerge<Row: SyncRow>(_ localRows: [any SyncRow], _ incoming: [Row]) -> MergePlan<Row> {
    let byId = Dictionary(localRows.map { ($0.id, $0) }, uniquingKeysWith: { _, last in last })
    var plan = MergePlan<Row>()

    for row in incoming {
        if resolveIncoming(byId[row.id], row) == .apply { plan.apply.append(row) }
        else { plan.skipped.append(row) }
    }
    return plan
}

/// Rows the server has not seen. A row edited again while a push was in flight
/// stays pending, so nothing is lost.
public func pendingRows<Row: SyncTracked>(_ rows: [Row]) -> [Row] {
    rows.filter { $0.syncStatus == .pending }
}

public func isDeleted(_ row: some SyncRow) -> Bool {
    row.deletedAt != nil
}
