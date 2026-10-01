import Foundation

public typealias Id = String

/// UUIDv7: time-ordered, so client-generated primary keys stay index-friendly on
/// the server and never need remapping after a sync.
public func newId(now: Date = .now) -> Id {
    var bytes = [UInt8](repeating: 0, count: 16)
    var generator = SystemRandomNumberGenerator()
    for index in bytes.indices { bytes[index] = generator.next() }
    let timestamp = UInt64(now.timeIntervalSince1970 * 1000)
    for index in 0..<6 {
        bytes[index] = UInt8(truncatingIfNeeded: timestamp >> (8 * (5 - index)))
    }
    bytes[6] = (bytes[6] & 0x0F) | 0x70
    bytes[8] = (bytes[8] & 0x3F) | 0x80
    let hex = bytes.map { String(format: "%02x", $0) }.joined()
    let groups = [0..<8, 8..<12, 12..<16, 16..<20, 20..<32].map { range in
        let start = hex.index(hex.startIndex, offsetBy: range.lowerBound)
        let end = hex.index(hex.startIndex, offsetBy: range.upperBound)
        return String(hex[start..<end])
    }
    return groups.joined(separator: "-")
}

/// Milliseconds since 1970 encoded in the first 48 bits of a UUIDv7.
public func timestampOf(_ id: Id) -> Int? {
    Int(String(id.replacingOccurrences(of: "-", with: "").prefix(12)), radix: 16)
}
