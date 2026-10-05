#if DEBUG
import SyncdayCore

/// A stable coin flip per key, so reseeding draws the same history. The same
/// hash as the old app's, over UTF-16 units, so both draw the same fortnight.
public func chance(_ key: String, _ rate: Double) -> Bool {
    Double(sampleHash(key) % 1000) / 1000 < rate
}

func sampleHash(_ key: String) -> UInt32 {
    key.unicodeScalars.reduce(UInt32(0)) { hash, scalar in
        hash &* 31 &+ UInt32(String(scalar).utf16.first ?? 0)
    }
}

/// Every day from `from` up to but not including `to`.
public func daysBetween(_ from: LocalDate, _ to: LocalDate) -> [LocalDate] {
    from < to ? from.dates(through: to.adding(days: -1)) : []
}

public func occursOn(_ event: SampleEvent, _ day: LocalDate, monday: LocalDate) -> Bool {
    switch event.freq {
    case .daily: true
    case .weekly: event.weekdays.contains(day.weekday)
    case .none, .monthly: day == monday.adding(days: event.dayOffset)
    }
}

public func minutesOf(_ time: String) -> Minutes {
    let parts = time.split(separator: ":").map { Int($0) ?? 0 }
    return (parts.first ?? 0) * 60 + (parts.dropFirst().first ?? 0)
}
#endif
