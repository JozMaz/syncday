import CryptoKit
import Foundation

/// Whether a habit's count can come from Apple Health: a goal counted in steps.
public func countsHealthSteps(_ habit: Habit) -> Bool {
    habit.unit == .steps && habit.kind == .counter
}

/// The one log a day that carries a person's Apple Health steps for a habit.
/// Its id is derived rather than random, so two of their devices write the
/// same row instead of counting the day twice.
public func healthStepsLogId(userId: Id, habitId: Id, date: LocalDate) -> Id {
    var bytes = Array(SHA256.hash(data: Data("health-steps:\(userId):\(habitId):\(date)".utf8)).prefix(16))
    bytes[6] = (bytes[6] & 0x0F) | 0x80
    bytes[8] = (bytes[8] & 0x3F) | 0x80
    let hex = bytes.map { String(format: "%02x", $0) }.joined()
    let parts = [hex.prefix(8), hex.dropFirst(8).prefix(4), hex.dropFirst(12).prefix(4), hex.dropFirst(16).prefix(4), hex.dropFirst(20)]
    return parts.joined(separator: "-")
}

/// What the Health log adds on top of steps logged by hand, so the day shows
/// the Health count and is never counted twice.
public func healthStepsTopUp(steps: Int, loggedByHand: Int) -> Int {
    max(0, steps - loggedByHand)
}
