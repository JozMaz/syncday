extension String {
    /// JavaScript's `trim()`: strips whitespace and line breaks from both ends.
    var trimmed: String {
        String(drop(while: \.isWhitespace).reversed().drop(while: \.isWhitespace).reversed())
    }
}
