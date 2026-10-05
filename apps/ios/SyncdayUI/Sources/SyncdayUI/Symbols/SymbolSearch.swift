import Foundation

extension SymbolCatalogue {
    /// Groups narrowed to the symbols matching every word typed; a group name
    /// match keeps it whole. Symbol names read as words once the dots go, so
    /// "figure.run" matches "run".
    public static func filter(_ groups: [SymbolGroup], query: String) -> [SymbolGroup] {
        let terms = query.lowercased().split(whereSeparator: \.isWhitespace).map(String.init)
        guard !terms.isEmpty else { return groups }

        return groups.compactMap { group in
            let title = group.title.lowercased()
            if terms.allSatisfy({ title.contains($0) }) { return group }
            let symbols = group.symbols.filter { symbol in
                let words = symbol.replacingOccurrences(of: ".", with: " ")
                return terms.allSatisfy { words.contains($0) }
            }
            return symbols.isEmpty ? nil : SymbolGroup(title: group.title, symbols: symbols)
        }
    }
}
