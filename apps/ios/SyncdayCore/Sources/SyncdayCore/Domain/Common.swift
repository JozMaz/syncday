/// Timestamps stay ISO-8601 strings, as the server sends them: they compare
/// correctly as text, which is all last-write-wins merging needs.
public typealias Timestamp = String

public protocol SyncMeta {
    var createdAt: Timestamp { get }
    var updatedAt: Timestamp { get }
    var deletedAt: Timestamp? { get }
}

extension SyncMeta {
    public var isDeleted: Bool { deletedAt != nil }
}

/// Ordered around the hue wheel so the picker reads as a spectrum.
public enum ColorKey: String, CaseIterable, Codable, Hashable, Sendable {
    case red, coral, orange, amber, lime, green, mint, teal, cyan, sky, blue
    case indigo, violet, purple, magenta, pink, rose, brown, sand, slate, graphite

    /// The app's own accent. Deliberately a short list: this tints the whole
    /// interface, where too much choice reads as noise. Activities draw from the
    /// full set instead.
    public static let accents: [ColorKey] = [.blue, .indigo, .purple, .pink, .red, .orange, .green]
}

public enum ThemeMode: String, CaseIterable, Codable, Hashable, Sendable {
    case system, light, dark
}

/// Full-app looks beyond the accent. `default` is the free one.
public enum ThemeId: String, CaseIterable, Codable, Hashable, Sendable {
    case `default`, midnight, paper, forest, rose
}

public enum Priority: String, CaseIterable, Codable, Hashable, Sendable {
    case none, high
}

public enum Plan: String, CaseIterable, Codable, Hashable, Sendable {
    case free, pro
}
