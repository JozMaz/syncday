import Foundation

/// When to ask for an App Store rating: only at a good moment, a day where
/// everything planned got done, and only from someone who has been using the
/// app for a while and has had a few such days. Asked at most once per
/// version and a few months apart; iOS limits it further on its own.
public struct ReviewPromptState: Codable, Hashable, Sendable {
    public static let daysUsedFirst = 7
    public static let goodDaysFirst = 3
    public static let daysBetweenAsks = 120

    public var firstSeen: Date?
    /// Days where everything planned was done, the latest few.
    public var goodDays: [LocalDate]
    public var lastAsked: Date?
    public var lastAskedVersion: String?

    public init(firstSeen: Date? = nil, goodDays: [LocalDate] = [], lastAsked: Date? = nil, lastAskedVersion: String? = nil) {
        self.firstSeen = firstSeen
        self.goodDays = goodDays
        self.lastAsked = lastAsked
        self.lastAskedVersion = lastAskedVersion
    }

    /// Notes a day where everything got done, once per day.
    public mutating func recordGoodDay(_ date: LocalDate) {
        guard !goodDays.contains(date) else { return }
        goodDays = Array((goodDays + [date]).suffix(10))
    }

    public func shouldAsk(now: Date, version: String) -> Bool {
        guard let firstSeen, now.timeIntervalSince(firstSeen) >= Self.days(Self.daysUsedFirst) else { return false }
        guard goodDays.count >= Self.goodDaysFirst, lastAskedVersion != version else { return false }
        return lastAsked.map { now.timeIntervalSince($0) >= Self.days(Self.daysBetweenAsks) } ?? true
    }

    public mutating func asked(now: Date, version: String) {
        lastAsked = now
        lastAskedVersion = version
    }

    private static func days(_ count: Int) -> TimeInterval {
        TimeInterval(count) * 24 * 60 * 60
    }
}
