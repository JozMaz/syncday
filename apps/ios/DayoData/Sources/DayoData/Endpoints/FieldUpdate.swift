/// One field of a PATCH body. The server reads a missing key as "leave it" and
/// an explicit null as "clear it", which a plain Optional cannot tell apart.
public enum FieldUpdate<Value: Encodable & Sendable>: Sendable {
    case unchanged
    case clear
    case set(Value)
}

extension FieldUpdate: Equatable where Value: Equatable {}

extension KeyedEncodingContainer {
    mutating func encode<Value>(_ update: FieldUpdate<Value>, forKey key: Key) throws {
        switch update {
        case .unchanged: break
        case .clear: try encodeNil(forKey: key)
        case .set(let value): try encode(value, forKey: key)
        }
    }
}
