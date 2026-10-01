extension APIError {
    /// Per-field complaints from a form endpoint (400), keyed by field name.
    public var fields: [String: String] {
        if case .http(_, _, _, let fields) = self { fields } else { [:] }
    }

    /// The server's machine-readable reason, e.g. `member_limit`.
    public var code: String? {
        if case .http(_, _, let code, _) = self { code } else { nil }
    }
}
